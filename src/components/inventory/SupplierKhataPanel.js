import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, MessageCircle, FileText, X, CheckCircle2, AlertTriangle, IndianRupee } from 'lucide-react';
import { API_URL } from '../../config/api';
import './InventorySuite.css';

/**
 * Supplier & Vendor Khata Panel + Two-Way Summary Cards (You'll Get vs You'll Give).
 * Integrates seamlessly inside KhataLedger.js while keeping existing Customer Khata intact.
 */
export function TwoWaySummaryHeader({ summary, onSwitchTab, activeLedgerTab }) {
  if (!summary) return null;
  const net = Number(summary.netMarketBalance || 0);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 1.2fr', gap: 14, marginBottom: 16 }}>
      {/* Green Card: You'll Get (Customer Receivables) */}
      <div
        onClick={() => onSwitchTab && onSwitchTab('customers')}
        style={{
          background: '#ecfdf5',
          border: activeLedgerTab === 'customers' ? '2px solid #10b981' : '1px solid #a7f3d0',
          borderRadius: 14,
          padding: '16px 20px',
          cursor: 'pointer'
        }}
      >
        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#047857', letterSpacing: '0.04em' }}>YOU'LL GET (CUSTOMER RECEIVABLES)</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#059669', marginTop: 4 }}>
          ₹{Number(summary.youWillGet || 0).toLocaleString('en-IN')}
        </div>
        <div style={{ fontSize: 12.5, color: '#065f46', marginTop: 4 }}>
          From {summary.customerCount || 0} Regular Customer(s) • Click to view Customer Khata
        </div>
      </div>

      {/* Center Card: Net Market Balance */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 14,
        padding: '16px 18px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>NET MARKET BALANCE</div>
        <div style={{ fontSize: 24, fontWeight: 800, color: net >= 0 ? '#059669' : '#dc2626', marginTop: 4 }}>
          {net < 0 ? `-₹${Math.abs(net).toLocaleString('en-IN')}` : `₹${net.toLocaleString('en-IN')}`}
        </div>
        <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
          {net >= 0 ? 'Net Receivable Position' : 'Net Payable Position'}
        </div>
      </div>

      {/* Red Card: You'll Give (Supplier Payables) */}
      <div
        onClick={() => onSwitchTab && onSwitchTab('suppliers')}
        style={{
          background: '#fef2f2',
          border: activeLedgerTab === 'suppliers' ? '2px solid #ef4444' : '1px solid #fecaca',
          borderRadius: 14,
          padding: '16px 20px',
          cursor: 'pointer'
        }}
      >
        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#b91c1c', letterSpacing: '0.04em' }}>YOU'LL GIVE (VENDOR PAYABLES)</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#dc2626', marginTop: 4 }}>
          ₹{Number(summary.youWillGive || 0).toLocaleString('en-IN')}
        </div>
        <div style={{ fontSize: 12.5, color: '#991b1b', marginTop: 4 }}>
          To {summary.supplierCount || 0} Raw Material Vendor(s)
          {summary.supplierAdvance > 0 ? ` • Advance: ₹${summary.supplierAdvance.toLocaleString('en-IN')}` : ''}
        </div>
      </div>
    </div>
  );
}

export default function SupplierKhataPanel({ onSummaryChange }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', phone: '', category: 'Dairy & Mandi', gstin: '', openingBalance: '0' });

  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const [billsModal, setBillsModal] = useState({ open: false, supplier: null, bills: [] });

  const onSummaryChangeRef = useRef(onSummaryChange);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  const loadSuppliers = useCallback(async (notifySummary = false) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/khata/suppliers`, {
        headers: { 'x-auth-token': token }
      });
      setSuppliers(res.data?.suppliers || []);
      if (notifySummary && onSummaryChangeRef.current) onSummaryChangeRef.current();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers(false);
  }, [loadSuppliers]);

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/khata/suppliers`, supForm, {
        headers: { 'x-auth-token': token }
      });
      toast.success('Supplier added!');
      setShowAddSupplier(false);
      setSupForm({ name: '', phone: '', category: 'Dairy & Mandi', gstin: '', openingBalance: '0' });
      loadSuppliers(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create supplier');
    }
  };

  const handlePaySupplier = async (e) => {
    e.preventDefault();
    if (!payTarget || !Number(payAmount)) return;
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/khata/suppliers/${payTarget._id}/settle`, {
        amount: Number(payAmount),
        paymentMode: payMode,
        referenceNo: payRef,
        notes: payNotes
      }, { headers: { 'x-auth-token': token } });
      toast.success('Supplier payment recorded!');
      if (res.data?.whatsappSlipText && payTarget.phone) {
        const cleanPh = String(payTarget.phone).replace(/\D/g, '');
        const waNum = cleanPh.length === 10 ? `91${cleanPh}` : cleanPh;
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(res.data.whatsappSlipText)}`, '_blank', 'noopener,noreferrer');
      }
      setPayTarget(null);
      setPayAmount('');
      setPayRef('');
      setPayNotes('');
      loadSuppliers(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment failed');
    }
  };

  const openBills = async (sup) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/khata/suppliers/${sup._id}/bills`, {
        headers: { 'x-auth-token': token }
      });
      setBillsModal({ open: true, supplier: sup, bills: res.data?.bills || [] });
    } catch {
      toast.error('Failed to load supplier bills');
    }
  };

  const sendWhatsappLedger = (sup) => {
    const cleanPh = String(sup.phone || '').replace(/\D/g, '');
    const waNum = cleanPh.length === 10 ? `91${cleanPh}` : cleanPh;
    const bal = Number(sup.currentBalance || 0);
    const msg = `Namaste ${sup.name},\nDineviq Khata Summary:\nTotal Purchases: ₹${Number(sup.totalPurchases || 0).toLocaleString('en-IN')}\nTotal Paid: ₹${Number(sup.totalPaid || 0).toLocaleString('en-IN')}\n${bal >= 0 ? `Current Payable Due: ₹${bal.toLocaleString('en-IN')}` : `Advance Balance with You: ₹${Math.abs(bal).toLocaleString('en-IN')}`}`;
    window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const filtered = suppliers.filter(s =>
    !search.trim() || `${s.name} ${s.phone} ${s.category}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <div className="inv-card">
        <div className="inv-tabs-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <input
              type="text"
              className="inv-search-input"
              style={{ maxWidth: 320, paddingLeft: 14 }}
              placeholder="Search supplier name, phone, category..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <span style={{ fontSize: 12, color: '#64748b' }}>Synced automatically with Purchase Inward & AI OCR bills</span>
          </div>
          <button type="button" className="inv-btn inv-btn-primary" onClick={() => setShowAddSupplier(true)}>
            <Plus size={15} /> Add Supplier
          </button>
        </div>

        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Supplier Name & Contact</th>
                <th>Category</th>
                <th>Total Purchases</th>
                <th>Total Paid</th>
                <th>Current Balance</th>
                <th>Last Bill Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>Loading suppliers...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>No suppliers yet. Click "+ Add Supplier" or scan a vendor bill!</td></tr>
              ) : filtered.map(sup => {
                const bal = Number(sup.currentBalance || 0);
                return (
                  <tr key={sup._id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{sup.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{sup.phone}</div>
                    </td>
                    <td><span className="inv-pill inv-pill-blue">{sup.category}</span></td>
                    <td style={{ fontWeight: 600 }}>₹{Number(sup.totalPurchases || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 600 }}>₹{Number(sup.totalPaid || 0).toLocaleString('en-IN')}</td>
                    <td>
                      {bal > 0 ? (
                        <span className="inv-pill inv-pill-red">₹{bal.toLocaleString('en-IN')} DUE</span>
                      ) : bal < 0 ? (
                        <span className="inv-pill inv-pill-green">₹{Math.abs(bal).toLocaleString('en-IN')} ADVANCE</span>
                      ) : (
                        <span className="inv-pill inv-pill-green">Settled ₹0</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {sup.lastBillDate ? new Date(sup.lastBillDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="inv-btn inv-btn-primary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => { setPayTarget(sup); setPayAmount(bal > 0 ? String(bal) : ''); }}
                        >
                          <IndianRupee size={13} /> Pay Supplier
                        </button>
                        <button
                          type="button"
                          className="inv-btn inv-btn-whatsapp"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => sendWhatsappLedger(sup)}
                        >
                          <MessageCircle size={13} /> WhatsApp
                        </button>
                        <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => openBills(sup)}>
                          <FileText size={13} /> View Bills
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Supplier Modal */}
      {showAddSupplier && (
        <div className="inv-modal-backdrop" onClick={() => setShowAddSupplier(false)}>
          <div className="inv-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Add Raw Material Supplier</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setShowAddSupplier(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddSupplier}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="inv-label">Supplier / Mandi Vendor Name *</label>
                  <input className="inv-input" placeholder="e.g. Ramesh Dairy & Mandi" value={supForm.name} onChange={e => setSupForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="inv-label">WhatsApp / Phone *</label>
                  <input className="inv-input" placeholder="e.g. 9876543210" value={supForm.phone} onChange={e => setSupForm(f => ({ ...f, phone: e.target.value }))} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Category</label>
                    <input className="inv-input" value={supForm.category} onChange={e => setSupForm(f => ({ ...f, category: e.target.value }))} />
                  </div>
                  <div>
                    <label className="inv-label">Opening Due (₹, negative = Advance)</label>
                    <input type="number" className="inv-input" value={supForm.openingBalance} onChange={e => setSupForm(f => ({ ...f, openingBalance: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setShowAddSupplier(false)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary"><CheckCircle2 size={15} /> Save Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Supplier Modal */}
      {payTarget && (
        <div className="inv-modal-backdrop" onClick={() => setPayTarget(null)}>
          <div className="inv-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Record Payment: {payTarget.name}</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setPayTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handlePaySupplier}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: 10, fontSize: 13 }}>
                  Current Balance: <strong>₹{Number(payTarget.currentBalance || 0).toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <label className="inv-label">Amount Paid (₹) *</label>
                  <input type="number" step="0.01" min="0.01" className="inv-input" value={payAmount} onChange={e => setPayAmount(e.target.value)} required />
                </div>
                <div>
                  <label className="inv-label">Payment Mode</label>
                  <select className="inv-input" value={payMode} onChange={e => setPayMode(e.target.value)}>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank_Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="inv-label">UTR / Reference No.</label>
                  <input className="inv-input" placeholder="Optional UTR" value={payRef} onChange={e => setPayRef(e.target.value)} />
                </div>
                <div>
                  <label className="inv-label">Notes</label>
                  <input className="inv-input" placeholder="Optional note" value={payNotes} onChange={e => setPayNotes(e.target.value)} />
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setPayTarget(null)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary">Confirm & Send WhatsApp Slip</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Supplier Bills & Photo Proofs Modal */}
      {billsModal.open && (
        <div className="inv-modal-backdrop" onClick={() => setBillsModal({ open: false, supplier: null, bills: [] })}>
          <div className="inv-modal" style={{ maxWidth: 780 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Purchase Bills: {billsModal.supplier?.name}</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setBillsModal({ open: false, supplier: null, bills: [] })}><X size={16} /></button>
            </div>
            <div className="inv-modal-body">
              {billsModal.bills.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#64748b' }}>No purchase bills recorded yet for this supplier.</p>
              ) : billsModal.bills.map(b => (
                <div key={b._id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div>
                      <strong>Bill #{b.billNumber || b._id.slice(-6)}</strong> • {new Date(b.invoiceDate).toLocaleDateString('en-IN')}
                      {b.hasPriceSpike && (
                        <span className="inv-pill inv-pill-red" style={{ marginLeft: 8 }}><AlertTriangle size={11} /> Price Spike Alert</span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700 }}>
                      Total: ₹{b.totalAmount} (Paid: ₹{b.paidAmount} • Mode: {b.paymentMode})
                    </div>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569' }}>
                    {(b.items || []).map((it, idx) => (
                      <div key={idx}>
                        • {it.itemName}: {it.purchaseQty} {it.purchaseUnit} @ ₹{it.ratePerPurchaseUnit} = ₹{it.lineTotal}
                        {it.priceSpikeDetected && <span style={{ color: '#dc2626', fontWeight: 700 }}> (+{it.priceSpikePercent}% rate jump)</span>}
                      </div>
                    ))}
                  </div>
                  {b.billImageUrl && (
                    <div style={{ marginTop: 8 }}>
                      <a href={b.billImageUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>
                        View Uploaded Parchi / Bill Photo →
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
