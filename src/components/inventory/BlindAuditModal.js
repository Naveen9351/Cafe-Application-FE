import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, ShieldAlert, CheckCircle2, EyeOff } from 'lucide-react';
import { API_URL } from '../../config/api';
import './InventorySuite.css';

/**
 * Blind Physical Stock Audit Modal (Anti-Theft).
 * Staff NEVER sees system expected stock before submitting physical shelf counts.
 * Supervisors (Admin/Manager) receive the computed variance & loss summary immediately after submit.
 */
export default function BlindAuditModal({ isOpen, onClose, onCompleted }) {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [auditResult, setAuditResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setAuditResult(null);
    setNotes('');
    setCounts({});
    setLoading(true);
    const token = localStorage.getItem('token');
    axios.get(`${API_URL}/inventory/blind-audit-items`, {
      headers: { 'x-auth-token': token }
    })
      .then(res => setItems(res.data?.items || []))
      .catch(() => toast.error('Failed to load audit sheet'))
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const entered = items
      .filter(it => counts[it._id] !== undefined && counts[it._id] !== '')
      .map(it => ({
        inventoryId: it._id,
        actualCountedQty: Number(counts[it._id])
      }));

    if (entered.length === 0) {
      toast.error('Please enter physical shelf count for at least one item');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/inventory/blind-audit`, {
        counts: entered,
        notes
      }, { headers: { 'x-auth-token': token } });

      if (res.data?.auditLog) {
        setAuditResult(res.data.auditLog);
        toast.success('Blind Audit reconciled!');
      } else {
        toast.success(res.data?.message || 'Physical count submitted to supervisor!');
        onClose();
      }
      if (onCompleted) onCompleted();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Audit submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="inv-modal-backdrop" onClick={onClose}>
      <div className="inv-modal" style={{ maxWidth: '760px' }} onClick={e => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <EyeOff size={18} color="#2563eb" />
              Blind Physical Stock Audit (Theft Prevention)
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
              System stock is strictly hidden during counting. Enter exact shelf quantities in base units.
            </p>
          </div>
          <button type="button" className="inv-btn" style={{ padding: '6px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="inv-modal-body">
          {auditResult ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div className="inv-kpi-card" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
                  <div className="inv-kpi-label" style={{ color: '#b91c1c' }}>Missing / Shortage Loss</div>
                  <div className="inv-kpi-value" style={{ color: '#dc2626' }}>
                    ₹{Number(auditResult.totalShortageLoss || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="inv-kpi-card" style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}>
                  <div className="inv-kpi-label" style={{ color: '#047857' }}>Surplus Value</div>
                  <div className="inv-kpi-value" style={{ color: '#059669' }}>
                    ₹{Number(auditResult.totalSurplusValue || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="inv-table-wrap" style={{ border: '1px solid #e2e8f0', borderRadius: 10 }}>
                <table className="inv-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>System Expected</th>
                      <th>Physical Count</th>
                      <th>Variance</th>
                      <th>Financial Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(auditResult.items || []).map((r, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600 }}>{r.itemName}</td>
                        <td>{r.systemExpectedQty} {r.baseUnit}</td>
                        <td>{r.actualCountedQty} {r.baseUnit}</td>
                        <td>
                          <span className={`inv-pill ${r.varianceQty < 0 ? 'inv-pill-red' : (r.varianceQty > 0 ? 'inv-pill-green' : 'inv-pill-blue')}`}>
                            {r.varianceQty > 0 ? `+${r.varianceQty}` : r.varianceQty} {r.baseUnit}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: r.varianceValue < 0 ? '#dc2626' : '#059669' }}>
                          {r.varianceValue < 0 ? `-₹${Math.abs(r.varianceValue).toLocaleString('en-IN')}` : `₹${r.varianceValue.toLocaleString('en-IN')}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <form id="blind-audit-form" onSubmit={handleSubmit}>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', fontSize: 12.5, color: '#1e40af', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={16} />
                Leave items blank if not counting them in this shift. Only entered items will be reconciled.
              </div>

              {loading ? (
                <div style={{ padding: 30, textAlign: 'center', color: '#64748b' }}>Loading audit sheet...</div>
              ) : (
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden', marginBottom: 14 }}>
                  <table className="inv-table">
                    <thead>
                      <tr>
                        <th>Ingredient / Semi-Finished Item</th>
                        <th>Category</th>
                        <th style={{ width: 220 }}>Physical Shelf Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(it => (
                        <tr key={it._id}>
                          <td style={{ fontWeight: 600 }}>{it.itemName}</td>
                          <td><span className="inv-pill inv-pill-blue">{it.category}</span></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                className="inv-input"
                                placeholder={`Enter count (${it.baseUnit})`}
                                value={counts[it._id] ?? ''}
                                onChange={e => setCounts(prev => ({ ...prev, [it._id]: e.target.value }))}
                              />
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b', minWidth: 32 }}>{it.baseUnit}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div>
                <label className="inv-label">Shift / Audit Notes</label>
                <input
                  type="text"
                  className="inv-input"
                  placeholder="e.g., Night closing physical audit"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>
            </form>
          )}
        </div>

        <div className="inv-modal-footer">
          {auditResult ? (
            <button type="button" className="inv-btn inv-btn-primary" onClick={onClose}>
              <CheckCircle2 size={15} /> Done
            </button>
          ) : (
            <>
              <button type="button" className="inv-btn" onClick={onClose}>Cancel</button>
              <button type="submit" form="blind-audit-form" className="inv-btn inv-btn-primary" disabled={submitting}>
                {submitting ? 'Reconciling...' : 'Submit Blind Audit'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
