import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Plus, MessageCircle, FileText, X, CheckCircle2, AlertTriangle,
  IndianRupee, Edit3, Receipt, History, ArrowUpDown, Search
} from 'lucide-react';
import { API_URL } from '../../config/api';
import SmartInwardModal from './SmartInwardModal';
import InvPagination from './InvPagination';
import './InventorySuite.css';

/**
 * Legacy helper kept exported for compatibility; Vendor Khata now renders as its own dedicated page.
 */
export function TwoWaySummaryHeader({ summary, onSwitchTab, activeLedgerTab }) {
  if (!summary) return null;
  const net = Number(summary.netMarketBalance || 0);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr 1.2fr', gap: 14, marginBottom: 16 }}>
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
      </div>
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 18px', textAlign: 'center' }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>NET MARKET BALANCE</div>
        <div style={{ fontSize: 24, fontWeight: 800, color: net >= 0 ? '#059669' : '#dc2626', marginTop: 4 }}>
          {net < 0 ? `-₹${Math.abs(net).toLocaleString('en-IN')}` : `₹${net.toLocaleString('en-IN')}`}
        </div>
      </div>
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
      </div>
    </div>
  );
}

const INITIAL_SUPPLIER_FORM = {
  name: '',
  phone: '',
  category: 'Dairy & Mandi',
  gstin: '',
  address: '',
  openingBalance: '0',
  openingBalanceType: 'due' // 'due' | 'advance'
};

export default function SupplierKhataPanel({
  onSummaryChange,
  onSuppliersLoaded,
  inventoryItems = [],
  searchQuery = '',
  hideHeaderSearch = false,
  externalOpenAdd = false,
  onExternalAddHandled,
  onAfterInward
}) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('all'); // 'all' | 'due' | 'advance' | 'settled'
  const [sortBy, setSortBy] = useState('due_desc'); // 'due_desc' | 'name_asc' | 'recent_bill' | 'purchases_desc'
  const [vendorPage, setVendorPage] = useState(1);
  const [vendorPageSize, setVendorPageSize] = useState(8);

  // Add / Edit Supplier Modal
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [supForm, setSupForm] = useState(INITIAL_SUPPLIER_FORM);
  const [savingSupplier, setSavingSupplier] = useState(false);

  // Pay Supplier Modal
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [paying, setPaying] = useState(false);

  // Passbook / Bills & Settlement History Modal
  const [billsModal, setBillsModal] = useState({
    open: false,
    supplier: null,
    bills: [],
    tab: 'bills',
    loading: false
  });

  // Record Bill directly for a Vendor
  const [inwardTargetSupplierId, setInwardTargetSupplierId] = useState(null);
  const [showInwardModal, setShowInwardModal] = useState(false);

  const onSummaryChangeRef = useRef(onSummaryChange);
  const onSuppliersLoadedRef = useRef(onSuppliersLoaded);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
    onSuppliersLoadedRef.current = onSuppliersLoaded;
  }, [onSummaryChange, onSuppliersLoaded]);

  const loadSuppliers = useCallback(async (notifySummary = false) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/khata/suppliers`, {
        headers: { 'x-auth-token': token }
      });
      const list = res.data?.suppliers || [];
      setSuppliers(list);
      if (onSuppliersLoadedRef.current) onSuppliersLoadedRef.current(list);
      if (notifySummary && onSummaryChangeRef.current) onSummaryChangeRef.current();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load vendors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers(false);
  }, [loadSuppliers]);

  useEffect(() => {
    if (externalOpenAdd) {
      setEditingSupplierId(null);
      setSupForm(INITIAL_SUPPLIER_FORM);
      setShowSupplierModal(true);
      if (onExternalAddHandled) onExternalAddHandled();
    }
  }, [externalOpenAdd, onExternalAddHandled]);

  const openAddModal = () => {
    setEditingSupplierId(null);
    setSupForm(INITIAL_SUPPLIER_FORM);
    setShowSupplierModal(true);
  };

  const openEditModal = (sup) => {
    setEditingSupplierId(sup._id);
    setSupForm({
      name: sup.name || '',
      phone: sup.phone || '',
      category: sup.category || 'General Supplies',
      gstin: sup.gstin || '',
      address: sup.address || '',
      openingBalance: '0',
      openingBalanceType: 'due'
    });
    setShowSupplierModal(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!supForm.name.trim() || !supForm.phone.trim()) {
      toast.error('Vendor name and phone number are required');
      return;
    }
    setSavingSupplier(true);
    try {
      const token = localStorage.getItem('token');
      if (editingSupplierId) {
        await axios.put(`${API_URL}/khata/suppliers/${editingSupplierId}`, {
          name: supForm.name.trim(),
          phone: supForm.phone.trim(),
          category: supForm.category.trim() || 'General Supplies',
          gstin: supForm.gstin.trim(),
          address: supForm.address.trim()
        }, { headers: { 'x-auth-token': token } });
        toast.success('Vendor details updated!');
      } else {
        const rawBal = Math.abs(Number(supForm.openingBalance) || 0);
        const signedOpening = supForm.openingBalanceType === 'advance' ? -rawBal : rawBal;
        await axios.post(`${API_URL}/khata/suppliers`, {
          name: supForm.name.trim(),
          phone: supForm.phone.trim(),
          category: supForm.category.trim() || 'General Supplies',
          gstin: supForm.gstin.trim(),
          address: supForm.address.trim(),
          openingBalance: signedOpening
        }, { headers: { 'x-auth-token': token } });
        toast.success('Vendor added to Vendor Khata!');
      }
      setShowSupplierModal(false);
      setEditingSupplierId(null);
      setSupForm(INITIAL_SUPPLIER_FORM);
      loadSuppliers(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save vendor');
    } finally {
      setSavingSupplier(false);
    }
  };

  const handlePaySupplier = async (e) => {
    e.preventDefault();
    if (!payTarget || !Number(payAmount) || Number(payAmount) <= 0) {
      toast.error('Enter a valid payment amount');
      return;
    }
    setPaying(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/khata/suppliers/${payTarget._id}/settle`, {
        amount: Number(payAmount),
        paymentMode: payMode,
        referenceNo: payRef,
        notes: payNotes
      }, { headers: { 'x-auth-token': token } });
      toast.success('Vendor payment recorded!');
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
    } finally {
      setPaying(false);
    }
  };

  const openPassbook = async (sup, defaultTab = 'bills') => {
    setBillsModal({ open: true, supplier: sup, bills: [], tab: defaultTab, loading: true });
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/khata/suppliers/${sup._id}/bills`, {
        headers: { 'x-auth-token': token }
      });
      setBillsModal({
        open: true,
        supplier: res.data?.supplier || sup,
        bills: res.data?.bills || [],
        tab: defaultTab,
        loading: false
      });
    } catch {
      toast.error('Failed to load vendor passbook');
      setBillsModal(prev => ({ ...prev, loading: false }));
    }
  };

  const sendWhatsappLedger = (sup) => {
    const cleanPh = String(sup.phone || '').replace(/\D/g, '');
    const waNum = cleanPh.length === 10 ? `91${cleanPh}` : cleanPh;
    const bal = Number(sup.currentBalance || 0);
    const msg = `Namaste ${sup.name},\nVendor Khata Summary:\nTotal Purchases: ₹${Number(sup.totalPurchases || 0).toLocaleString('en-IN')}\nTotal Paid: ₹${Number(sup.totalPaid || 0).toLocaleString('en-IN')}\n${bal > 0 ? `Pending Payable Due: ₹${bal.toLocaleString('en-IN')}` : bal < 0 ? `Advance Paid to You: ₹${Math.abs(bal).toLocaleString('en-IN')}` : 'Account Settled (₹0)'}`;
    window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const counts = useMemo(() => ({
    all: suppliers.length,
    due: suppliers.filter(s => Number(s.currentBalance || 0) > 0).length,
    advance: suppliers.filter(s => Number(s.currentBalance || 0) < 0).length,
    settled: suppliers.filter(s => Number(s.currentBalance || 0) === 0).length
  }), [suppliers]);

  const effectiveSearch = hideHeaderSearch ? searchQuery : search;

  const filtered = useMemo(() => {
    const q = effectiveSearch.trim().toLowerCase();
    const list = suppliers.filter(s => {
      const bal = Number(s.currentBalance || 0);
      if (balanceFilter === 'due' && bal <= 0) return false;
      if (balanceFilter === 'advance' && bal >= 0) return false;
      if (balanceFilter === 'settled' && bal !== 0) return false;
      if (q) {
        const hay = `${s.name} ${s.phone} ${s.category} ${s.gstin || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortBy === 'purchases_desc') return (Number(b.totalPurchases) || 0) - (Number(a.totalPurchases) || 0);
      if (sortBy === 'recent_bill') {
        const da = a.lastBillDate ? new Date(a.lastBillDate).getTime() : 0;
        const db = b.lastBillDate ? new Date(b.lastBillDate).getTime() : 0;
        return db - da;
      }
      return (Number(b.currentBalance) || 0) - (Number(a.currentBalance) || 0);
    });
  }, [suppliers, balanceFilter, effectiveSearch, sortBy]);

  useEffect(() => {
    setVendorPage(1);
  }, [balanceFilter, effectiveSearch, sortBy, vendorPageSize]);

  const paginatedSuppliers = useMemo(() => {
    const start = (vendorPage - 1) * vendorPageSize;
    return filtered.slice(start, start + vendorPageSize);
  }, [filtered, vendorPage, vendorPageSize]);

  const paymentHistory = useMemo(() => {
    const list = billsModal.supplier?.settlementHistory || [];
    return [...list].sort((a, b) => new Date(b.paidAt || 0) - new Date(a.paidAt || 0));
  }, [billsModal.supplier]);

  return (
    <div>
      <div className="inv-card">
        <div className="inv-tabs-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            {!hideHeaderSearch && (
              <div style={{ position: 'relative', minWidth: 220, flex: '1 1 240px', maxWidth: 320 }}>
                <Search size={14} color="#64748b" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  className="inv-search-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Search vendor name, phone..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            )}

            <div className="inv-tabs">
              {[
                { id: 'all', label: `All (${counts.all})` },
                { id: 'due', label: `You Owe (${counts.due})` },
                { id: 'advance', label: `Advance (${counts.advance})` },
                { id: 'settled', label: `Settled (${counts.settled})` }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  className={`inv-tab ${balanceFilter === f.id ? 'inv-tab-active' : ''}`}
                  onClick={() => setBalanceFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <ArrowUpDown size={13} color="#64748b" />
            <select
              className="inv-input"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              title="Sort Vendors"
            >
              <option value="due_desc">Highest Due</option>
              <option value="purchases_desc">Highest Purchases</option>
              <option value="recent_bill">Latest Bill</option>
              <option value="name_asc">Name (A → Z)</option>
            </select>
            {!hideHeaderSearch && (
              <button type="button" className="inv-btn inv-btn-primary" onClick={openAddModal}>
                <Plus size={15} /> Add Vendor
              </button>
            )}
          </div>
        </div>

        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Purchases</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Last Bill</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>Loading vendors...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 34, color: '#64748b' }}>
                    {suppliers.length === 0
                      ? 'No vendors added yet. Click "+ Add Vendor" or add a stock bill in Inventory.'
                      : 'No vendors match the selected filter or search.'}
                  </td>
                </tr>
              ) : paginatedSuppliers.map(sup => {
                const bal = Number(sup.currentBalance || 0);
                return (
                  <tr key={sup._id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>{sup.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {sup.phone}{sup.category ? ` • ${sup.category}` : ''}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>₹{Number(sup.totalPurchases || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>₹{Number(sup.totalPaid || 0).toLocaleString('en-IN')}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {bal > 0 ? (
                        <span className="inv-pill inv-pill-red" style={{ whiteSpace: 'nowrap' }}>You Owe ₹{bal.toLocaleString('en-IN')}</span>
                      ) : bal < 0 ? (
                        <span className="inv-pill inv-pill-green" style={{ whiteSpace: 'nowrap' }}>Advance ₹{Math.abs(bal).toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="inv-pill inv-pill-green" style={{ whiteSpace: 'nowrap' }}>Settled ₹0</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                      {sup.lastBillDate ? new Date(sup.lastBillDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'nowrap', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="inv-btn inv-btn-primary"
                          style={{ padding: '5px 9px', fontSize: 12 }}
                          onClick={() => { setPayTarget(sup); setPayAmount(bal > 0 ? String(bal) : ''); }}
                        >
                          <IndianRupee size={12} /> Pay
                        </button>
                        <button
                          type="button"
                          className="inv-btn"
                          style={{ padding: '5px 9px', fontSize: 12 }}
                          onClick={() => {
                            setInwardTargetSupplierId(sup._id);
                            setShowInwardModal(true);
                          }}
                          title="Record a purchase bill from this vendor"
                        >
                          + Bill
                        </button>
                        <button
                          type="button"
                          className="inv-btn"
                          style={{ padding: '5px 9px', fontSize: 12 }}
                          onClick={() => openPassbook(sup, 'bills')}
                        >
                          Passbook
                        </button>
                        <button
                          type="button"
                          className="inv-btn"
                          style={{ padding: '5px 8px' }}
                          onClick={() => openEditModal(sup)}
                          title="Edit Vendor"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="inv-btn inv-btn-whatsapp"
                          style={{ padding: '5px 8px' }}
                          title="Send Summary on WhatsApp"
                          onClick={() => sendWhatsappLedger(sup)}
                        >
                          <MessageCircle size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <InvPagination
          totalItems={filtered.length}
          currentPage={vendorPage}
          pageSize={vendorPageSize}
          onPageChange={setVendorPage}
          onPageSizeChange={setVendorPageSize}
        />
      </div>

      {/* Add / Edit Vendor Modal */}
      {showSupplierModal && (
        <div className="inv-modal-backdrop" onClick={() => setShowSupplierModal(false)}>
          <div className="inv-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                {editingSupplierId ? 'Edit Vendor Details' : 'Add New Vendor / Supplier'}
              </h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setShowSupplierModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveSupplier}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="inv-label">Vendor / Mandi Supplier Name *</label>
                  <input className="inv-input" placeholder="e.g. Ramesh Dairy & Mandi" value={supForm.name} onChange={e => setSupForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">WhatsApp / Phone *</label>
                    <input className="inv-input" placeholder="e.g. 9876543210" value={supForm.phone} onChange={e => setSupForm(f => ({ ...f, phone: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="inv-label">Category</label>
                    <input className="inv-input" placeholder="e.g. Dairy, Packaging" value={supForm.category} onChange={e => setSupForm(f => ({ ...f, category: e.target.value }))} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">GSTIN (Optional)</label>
                    <input className="inv-input" placeholder="Optional GST No." value={supForm.gstin} onChange={e => setSupForm(f => ({ ...f, gstin: e.target.value }))} />
                  </div>
                  <div>
                    <label className="inv-label">Address / Mandi Location</label>
                    <input className="inv-input" placeholder="Optional address" value={supForm.address} onChange={e => setSupForm(f => ({ ...f, address: e.target.value }))} />
                  </div>
                </div>

                {!editingSupplierId && (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                    <label className="inv-label" style={{ marginBottom: 8 }}>Opening Balance (Before Using This App)</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                      <button
                        type="button"
                        onClick={() => setSupForm(f => ({ ...f, openingBalanceType: 'due' }))}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: supForm.openingBalanceType === 'due' ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
                          background: supForm.openingBalanceType === 'due' ? '#fef2f2' : '#ffffff',
                          color: supForm.openingBalanceType === 'due' ? '#b91c1c' : '#475569'
                        }}
                      >
                        You Owe Vendor (Due)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSupForm(f => ({ ...f, openingBalanceType: 'advance' }))}
                        style={{
                          padding: '7px 10px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: supForm.openingBalanceType === 'advance' ? '1.5px solid #059669' : '1px solid #cbd5e1',
                          background: supForm.openingBalanceType === 'advance' ? '#ecfdf5' : '#ffffff',
                          color: supForm.openingBalanceType === 'advance' ? '#047857' : '#475569'
                        }}
                      >
                        Advance Already Paid
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="inv-input"
                      placeholder="0"
                      value={supForm.openingBalance}
                      onChange={e => setSupForm(f => ({ ...f, openingBalance: e.target.value }))}
                    />
                  </div>
                )}
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setShowSupplierModal(false)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary" disabled={savingSupplier}>
                  <CheckCircle2 size={15} /> {savingSupplier ? 'Saving...' : (editingSupplierId ? 'Save Changes' : 'Save Vendor')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Vendor Modal */}
      {payTarget && (
        <div className="inv-modal-backdrop" onClick={() => setPayTarget(null)}>
          <div className="inv-modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Pay Vendor: {payTarget.name}</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setPayTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handlePaySupplier}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{
                  background: Number(payTarget.currentBalance || 0) > 0 ? '#fef2f2' : '#ecfdf5',
                  border: `1px solid ${Number(payTarget.currentBalance || 0) > 0 ? '#fecaca' : '#a7f3d0'}`,
                  borderRadius: 9,
                  padding: 11,
                  fontSize: 13
                }}>
                  {Number(payTarget.currentBalance || 0) > 0 ? (
                    <>Pending Payable Due: <strong style={{ color: '#dc2626' }}>₹{Number(payTarget.currentBalance || 0).toLocaleString('en-IN')}</strong></>
                  ) : Number(payTarget.currentBalance || 0) < 0 ? (
                    <>Existing Advance Paid: <strong style={{ color: '#059669' }}>₹{Math.abs(Number(payTarget.currentBalance || 0)).toLocaleString('en-IN')}</strong></>
                  ) : (
                    <>Current Balance: <strong style={{ color: '#059669' }}>Settled (₹0)</strong></>
                  )}
                </div>

                <div>
                  <label className="inv-label">Amount Paid (₹) *</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="number" step="0.01" min="0.01" className="inv-input" value={payAmount} onChange={e => setPayAmount(e.target.value)} required />
                    {Number(payTarget.currentBalance || 0) > 0 && (
                      <button
                        type="button"
                        className="inv-btn"
                        style={{ whiteSpace: 'nowrap', fontSize: 12 }}
                        onClick={() => setPayAmount(String(payTarget.currentBalance))}
                      >
                        Full Due
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
                </div>

                <div>
                  <label className="inv-label">Notes</label>
                  <input className="inv-input" placeholder="Optional note (e.g. Week 2 dairy settlement)" value={payNotes} onChange={e => setPayNotes(e.target.value)} />
                </div>

                {Number(payAmount) > 0 && (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 11px', fontSize: 12, color: '#334155' }}>
                    {(() => {
                      const nextBal = Math.round(((Number(payTarget.currentBalance) || 0) - (Number(payAmount) || 0)) * 100) / 100;
                      if (nextBal > 0) return <>Remaining Due After Payment: <strong style={{ color: '#dc2626' }}>₹{nextBal.toLocaleString('en-IN')}</strong></>;
                      if (nextBal < 0) return <>Advance Credit After Payment: <strong style={{ color: '#059669' }}>₹{Math.abs(nextBal).toLocaleString('en-IN')}</strong></>;
                      return <>Balance After Payment: <strong style={{ color: '#059669' }}>Settled ₹0</strong></>;
                    })()}
                  </div>
                )}
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setPayTarget(null)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary" disabled={paying}>
                  {paying ? 'Recording...' : 'Confirm & Send WhatsApp Slip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Passbook: Purchase Bills & Payment Settlement History Modal */}
      {billsModal.open && (
        <div className="inv-modal-backdrop" onClick={() => setBillsModal({ open: false, supplier: null, bills: [], tab: 'bills', loading: false })}>
          <div className="inv-modal" style={{ maxWidth: 820 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                  Vendor Passbook: {billsModal.supplier?.name}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                  {billsModal.supplier?.phone} • Total Purchases: ₹{Number(billsModal.supplier?.totalPurchases || 0).toLocaleString('en-IN')} • Total Paid: ₹{Number(billsModal.supplier?.totalPaid || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setBillsModal({ open: false, supplier: null, bills: [], tab: 'bills', loading: false })}><X size={16} /></button>
            </div>

            <div style={{ padding: '10px 22px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div className="inv-tabs">
                <button
                  type="button"
                  className={`inv-tab ${billsModal.tab === 'bills' ? 'inv-tab-active' : ''}`}
                  onClick={() => setBillsModal(p => ({ ...p, tab: 'bills' }))}
                >
                  <Receipt size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  Purchase Bills ({billsModal.bills.length})
                </button>
                <button
                  type="button"
                  className={`inv-tab ${billsModal.tab === 'payments' ? 'inv-tab-active' : ''}`}
                  onClick={() => setBillsModal(p => ({ ...p, tab: 'payments' }))}
                >
                  <History size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  Payment History ({paymentHistory.length})
                </button>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                {(() => {
                  const bal = Number(billsModal.supplier?.currentBalance || 0);
                  if (bal > 0) return <span className="inv-pill inv-pill-red">You Owe ₹{bal.toLocaleString('en-IN')}</span>;
                  if (bal < 0) return <span className="inv-pill inv-pill-green">Advance ₹{Math.abs(bal).toLocaleString('en-IN')}</span>;
                  return <span className="inv-pill inv-pill-green">Settled ₹0</span>;
                })()}
              </div>
            </div>

            <div className="inv-modal-body">
              {billsModal.loading ? (
                <p style={{ textAlign: 'center', color: '#64748b', padding: 30 }}>Loading passbook...</p>
              ) : billsModal.tab === 'bills' ? (
                billsModal.bills.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>No purchase bills recorded yet for this vendor.</p>
                ) : billsModal.bills.map(b => (
                  <div key={b._id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                      <div>
                        <strong>Bill #{b.billNumber || b._id.slice(-6)}</strong> • {new Date(b.invoiceDate || b.createdAt).toLocaleDateString('en-IN')}
                        {b.hasPriceSpike && (
                          <span className="inv-pill inv-pill-red" style={{ marginLeft: 8 }}><AlertTriangle size={11} /> Price Spike Alert</span>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        Total: ₹{Number(b.totalAmount || 0).toLocaleString('en-IN')} (Paid: ₹{Number(b.paidAmount || 0).toLocaleString('en-IN')} • Mode: {b.paymentMode})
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
                ))
              ) : (
                paymentHistory.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>No direct vendor settlements recorded yet.</p>
                ) : (
                  <div className="inv-table-wrap" style={{ border: '1px solid #e2e8f0', borderRadius: 10 }}>
                    <table className="inv-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Amount Paid</th>
                          <th>Mode</th>
                          <th>UTR / Ref</th>
                          <th>Recorded By & Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentHistory.map((p, idx) => (
                          <tr key={idx}>
                            <td style={{ fontSize: 12, color: '#475569' }}>
                              {p.paidAt ? new Date(p.paidAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                            </td>
                            <td style={{ fontWeight: 700, color: '#059669' }}>₹{Number(p.amount || 0).toLocaleString('en-IN')}</td>
                            <td><span className="inv-pill inv-pill-blue">{String(p.paymentMode || 'UPI').replace('_', ' ')}</span></td>
                            <td style={{ fontSize: 12, color: '#475569' }}>{p.referenceNo || '—'}</td>
                            <td style={{ fontSize: 12, color: '#475569' }}>
                              <strong>{p.recordedBy || 'Admin'}</strong>{p.notes ? ` — ${p.notes}` : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Record Purchase Bill Modal pre-selected for this Vendor */}
      <SmartInwardModal
        isOpen={showInwardModal}
        initialMode="manual"
        inventoryItems={inventoryItems}
        suppliers={suppliers}
        preselectedSupplierId={inwardTargetSupplierId}
        onClose={() => {
          setShowInwardModal(false);
          setInwardTargetSupplierId(null);
        }}
        onSuccess={() => {
          loadSuppliers(true);
          if (onAfterInward) onAfterInward();
        }}
      />
    </div>
  );
}
