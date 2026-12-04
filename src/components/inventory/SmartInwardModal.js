import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Sparkles, Upload, Plus, Trash2, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { API_URL } from '../../config/api';
import './InventorySuite.css';

const PURCHASE_UNITS = ['Ltr', 'Kg', 'Box', 'Tray', 'Crate', 'Packet', 'packs', 'Tin', 'pcs', 'ml', 'g'];

/**
 * AI Smart Inward — Vendor Bill Scanner & Manual Purchase Inward Modal.
 * Supports Gemini Vision OCR bill parsing, inline editing, custom expiry dates,
 * price-spike awareness, and Cash/UPI/Khata/Split payment allocation.
 */
export default function SmartInwardModal({
  isOpen,
  initialMode = 'ocr', // 'ocr' | 'manual'
  inventoryItems = [],
  suppliers = [],
  preselectedInventory = null,
  preselectedSupplierId = null,
  onClose,
  onSuccess
}) {
  const [mode, setMode] = useState(initialMode);
  const [supplierId, setSupplierId] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [billImageUrl, setBillImageUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [lines, setLines] = useState([]);
  const [paymentMode, setPaymentMode] = useState('Khata'); // 'Cash' | 'UPI' | 'Khata' | 'Split'
  const [paidAmount, setPaidAmount] = useState('0');
  const [notes, setNotes] = useState('');

  // Quick inline new supplier creation
  const [showQuickSupplier, setShowQuickSupplier] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [localSuppliers, setLocalSuppliers] = useState(suppliers);

  // Quick inline new inventory item creation
  const [localItems, setLocalItems] = useState(inventoryItems);
  const [showQuickItem, setShowQuickItem] = useState(false);
  const [newInvName, setNewInvName] = useState('');
  const [newInvBaseUnit, setNewInvBaseUnit] = useState('g');
  const [newInvPurchaseUnit, setNewInvPurchaseUnit] = useState('Kg');
  const [newInvFactor, setNewInvFactor] = useState('1000');

  useEffect(() => {
    setLocalSuppliers(suppliers);
  }, [suppliers]);

  useEffect(() => {
    setLocalItems(inventoryItems);
  }, [inventoryItems]);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setBillNumber('');
    setInvoiceDate(new Date().toISOString().slice(0, 10));
    setBillImageUrl('');
    setPreviewUrl('');
    setOcrConfidence(null);
    setNotes('');
    setShowQuickSupplier(false);
    setShowQuickItem(false);

    if (preselectedInventory) {
      setSupplierId(preselectedSupplierId || preselectedInventory.defaultSupplierId?._id || preselectedInventory.defaultSupplierId || (suppliers[0]?._id || ''));
      setLines([{
        inventoryId: preselectedInventory._id,
        rawName: preselectedInventory.itemName,
        purchaseQty: 1,
        purchaseUnit: preselectedInventory.purchaseUnit || 'Kg',
        ratePerPurchaseUnit: '',
        lineTotal: 0,
        expiresAt: ''
      }]);
    } else {
      setSupplierId(preselectedSupplierId || suppliers[0]?._id || '');
      setLines([{
        inventoryId: inventoryItems[0]?._id || '',
        rawName: '',
        purchaseQty: 1,
        purchaseUnit: inventoryItems[0]?.purchaseUnit || 'Kg',
        ratePerPurchaseUnit: '',
        lineTotal: 0,
        expiresAt: ''
      }]);
    }
    setPaymentMode('Khata');
    setPaidAmount('0');
  }, [isOpen, initialMode, preselectedInventory, preselectedSupplierId, suppliers, inventoryItems]);

  const billTotal = useMemo(() => {
    return Math.round(lines.reduce((s, l) => s + (Number(l.lineTotal) || 0), 0) * 100) / 100;
  }, [lines]);

  useEffect(() => {
    if (paymentMode === 'Cash' || paymentMode === 'UPI') {
      setPaidAmount(String(billTotal));
    } else if (paymentMode === 'Khata') {
      setPaidAmount('0');
    }
  }, [paymentMode, billTotal]);

  const selectedSupplier = useMemo(
    () => localSuppliers.find(s => String(s._id) === String(supplierId)),
    [localSuppliers, supplierId]
  );

  const prevBalance = Number(selectedSupplier?.currentBalance) || 0;
  const effectivePaidNum = paymentMode === 'Khata' ? 0 : Math.max(0, Number(paidAmount) || 0);
  const newBalance = Math.round((prevBalance + billTotal - effectivePaidNum) * 100) / 100;

  if (!isOpen) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setIsScanning(true);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('bill', file);
      const res = await axios.post(`${API_URL}/inventory/ocr-parse`, formData, {
        headers: {
          'x-auth-token': token,
          'Content-Type': 'multipart/form-data'
        }
      });

      const data = res.data;
      setBillImageUrl(data.billImageUrl || '');
      if (data.supplierId) setSupplierId(data.supplierId);
      if (data.billNumber) setBillNumber(data.billNumber);
      if (data.invoiceDate) setInvoiceDate(data.invoiceDate);
      setOcrConfidence(data.confidence || 90);

      if (Array.isArray(data.items) && data.items.length > 0) {
        setLines(data.items.map(it => ({
          inventoryId: it.inventoryId || '',
          rawName: it.rawName || '',
          purchaseQty: it.purchaseQty || 1,
          purchaseUnit: it.purchaseUnit || 'Kg',
          ratePerPurchaseUnit: it.ratePerPurchaseUnit || 0,
          lineTotal: it.lineTotal || 0,
          expiresAt: ''
        })));
        toast.success(`OCR extracted ${data.items.length} line item(s)!`);
      } else {
        toast('Photo uploaded! Please review or add items manually.');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Bill scan failed. You can still enter items manually.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleAddLine = () => {
    setLines(prev => [
      ...prev,
      {
        inventoryId: localItems[0]?._id || '',
        rawName: '',
        purchaseQty: 1,
        purchaseUnit: localItems[0]?.purchaseUnit || 'Kg',
        ratePerPurchaseUnit: 0,
        lineTotal: 0,
        expiresAt: ''
      }
    ]);
  };

  const handleLineChange = (idx, field, val) => {
    setLines(prev => prev.map((row, i) => {
      if (i !== idx) return row;
      const updated = { ...row, [field]: val };
      if (field === 'inventoryId') {
        const inv = localItems.find(x => String(x._id) === String(val));
        if (inv) updated.purchaseUnit = inv.purchaseUnit || 'Kg';
      }
      if (field === 'purchaseQty' || field === 'ratePerPurchaseUnit') {
        const q = Number(field === 'purchaseQty' ? val : updated.purchaseQty) || 0;
        const r = Number(field === 'ratePerPurchaseUnit' ? val : updated.ratePerPurchaseUnit) || 0;
        updated.lineTotal = Math.round(q * r * 100) / 100;
      }
      return updated;
    }));
  };

  const handleCreateQuickItem = async () => {
    if (!newInvName.trim()) {
      toast.error('Item name is required');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/inventory`, {
        itemName: newInvName.trim(),
        baseUnit: newInvBaseUnit,
        purchaseUnit: newInvPurchaseUnit,
        conversionFactor: Number(newInvFactor) || 1,
        currentStock: 0,
        threshold: (Number(newInvFactor) || 1) * 2,
        defaultSupplierId: supplierId || null
      }, { headers: { 'x-auth-token': token } });
      const created = res.data?.item;
      if (created) {
        setLocalItems(prev => [created, ...prev]);
        setLines(prev => prev.map((l, idx) => (!l.inventoryId || idx === prev.length - 1) ? { ...l, inventoryId: created._id, purchaseUnit: created.purchaseUnit } : l));
        toast.success(`${created.itemName} created & ready!`);
      }
      setShowQuickItem(false);
      setNewInvName('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create item');
    }
  };

  const handleCreateQuickSupplier = async () => {
    if (!newSupName.trim() || !newSupPhone.trim()) {
      toast.error('Supplier name & phone are required');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/khata/suppliers`, {
        name: newSupName.trim(),
        phone: newSupPhone.trim()
      }, { headers: { 'x-auth-token': token } });
      const created = res.data.supplier;
      setLocalSuppliers(prev => [created, ...prev]);
      setSupplierId(created._id);
      setShowQuickSupplier(false);
      setNewSupName('');
      setNewSupPhone('');
      toast.success(`Supplier ${created.name} added!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add supplier');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supplierId) {
      toast.error('Please select or create a supplier');
      return;
    }
    const validLines = lines.filter(l => l.inventoryId && Number(l.purchaseQty) > 0);
    if (validLines.length === 0) {
      toast.error('Select at least one valid inventory item with quantity > 0');
      return;
    }

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/inventory/inward`, {
        supplierId,
        billNumber: billNumber.trim(),
        invoiceDate,
        billImageUrl,
        ocrConfidence,
        entrySource: billImageUrl ? 'ocr' : 'manual',
        items: validLines.map(l => ({
          inventoryId: l.inventoryId,
          purchaseQty: Number(l.purchaseQty),
          purchaseUnit: l.purchaseUnit,
          ratePerPurchaseUnit: Number(l.ratePerPurchaseUnit) || 0,
          lineTotal: Number(l.lineTotal) || 0,
          expiresAt: l.expiresAt || null
        })),
        paymentMode,
        paidAmount: effectivePaidNum,
        notes
      }, { headers: { 'x-auth-token': token } });

      if (res.data?.hasPriceSpike) {
        toast('⚠️ Price Spike Alert: One or more items increased >10% vs previous rate!', { icon: '📈', duration: 5000 });
      } else {
        toast.success('Stock updated & Vendor Khata synced!');
      }
      if (onSuccess) onSuccess(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to record purchase inward');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="inv-modal-backdrop" onClick={onClose}>
      <div className="inv-modal" style={{ maxWidth: (mode === 'ocr' || previewUrl) ? 'min(1060px, 95vw)' : 'min(780px, 95vw)' }} onClick={e => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                Add Stock Bill
              </h3>

            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="inv-tabs">
              <button
                type="button"
                className={`inv-tab ${mode === 'ocr' ? 'inv-tab-active' : ''}`}
                onClick={() => setMode('ocr')}
              >
                <Sparkles size={13} /> Scan Bill (AI OCR)
              </button>
              <button
                type="button"
                className={`inv-tab ${mode === 'manual' ? 'inv-tab-active' : ''}`}
                onClick={() => setMode('manual')}
              >
                Manual Entry
              </button>
            </div>
            <button type="button" className="inv-btn" style={{ padding: '6px' }} onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="inv-modal-body" style={{ overflowX: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: (mode === 'ocr' || previewUrl) ? '240px minmax(0, 1fr)' : 'minmax(0, 1fr)', gap: 16 }}>
              {/* Left Column: Bill Photo Scanner */}
              {(mode === 'ocr' || previewUrl) && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>Vendor Parchi / Invoice</span>
                    {ocrConfidence && (
                      <span className="inv-pill inv-pill-green" style={{ fontSize: 11 }}>{ocrConfidence}% Confidence</span>
                    )}
                  </div>

                  <label style={{
                    border: '1.5px dashed #cbd5e1',
                    borderRadius: 10,
                    padding: previewUrl ? '8px' : '32px 16px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: '#ffffff',
                    display: 'block'
                  }}>
                    <input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} style={{ display: 'none' }} />
                    {isScanning ? (
                      <div style={{ padding: '24px 0', color: '#2563eb' }}>
                        <Loader2 size={24} className="spin" style={{ margin: '0 auto 8px' }} />
                        <div style={{ fontSize: 12.5, fontWeight: 600 }}>Scanning bill with Gemini AI...</div>
                      </div>
                    ) : previewUrl ? (
                      <img src={previewUrl} alt="Vendor bill" style={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 8 }} />
                    ) : (
                      <div style={{ color: '#64748b' }}>
                        <Upload size={26} color="#2563eb" style={{ margin: '0 auto 8px' }} />
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Upload Bill / Parchi Photo</div>
                        <div style={{ fontSize: 11.5, marginTop: 4 }}>JPG, PNG or PDF • Auto-extracts items</div>
                      </div>
                    )}
                  </label>
                </div>
              )}

              {/* Right Column: Supplier, Line Items & Khata Allocation */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <label className="inv-label" style={{ marginBottom: 0 }}>Supplier *</label>
                      <button
                        type="button"
                        onClick={() => setShowQuickSupplier(s => !s)}
                        style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                      >
                        + New Supplier
                      </button>
                    </div>
                    <select className="inv-input" value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                      <option value="">Select Supplier...</option>
                      {localSuppliers.map(s => (
                        <option key={s._id} value={s._id}>
                          {s.name} (Bal: ₹{Number(s.currentBalance || 0).toLocaleString('en-IN')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">Invoice Date</label>
                    <input type="date" className="inv-input" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="inv-label">Bill / Parchi No.</label>
                    <input type="text" className="inv-input" placeholder="e.g. RDM-841" value={billNumber} onChange={e => setBillNumber(e.target.value)} />
                  </div>
                </div>

                {showQuickSupplier && (
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input className="inv-input" placeholder="Supplier Name *" value={newSupName} onChange={e => setNewSupName(e.target.value)} />
                    <input className="inv-input" placeholder="Phone *" value={newSupPhone} onChange={e => setNewSupPhone(e.target.value)} />
                    <button type="button" className="inv-btn inv-btn-primary" onClick={handleCreateQuickSupplier}>Save</button>
                  </div>
                )}

                {/* Extracted / Manual Line Items Table */}
                <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                  <div className="inv-table-wrap">
                    <table className="inv-table">
                      <thead>
                        <tr>
                          <th style={{ minWidth: 145, padding: '8px 8px' }}>Item</th>
                          <th style={{ width: 64, padding: '8px 6px' }}>Qty</th>
                          <th style={{ width: 76, padding: '8px 6px' }}>Unit</th>
                          <th style={{ width: 78, padding: '8px 6px' }}>Rate (₹)</th>
                          <th style={{ width: 82, padding: '8px 6px' }}>Total (₹)</th>
                          <th style={{ width: 128, padding: '8px 6px' }}>Expiry</th>
                          <th style={{ width: 32, padding: '8px 4px' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((row, idx) => (
                          <tr key={idx}>
                            <td style={{ padding: '7px 8px' }}>
                              <select
                                className="inv-input"
                                style={{ padding: '6px 8px', fontSize: 12.5 }}
                                value={row.inventoryId}
                                onChange={e => handleLineChange(idx, 'inventoryId', e.target.value)}
                              >
                                <option value="">-- Match Item --</option>
                                {localItems.map(inv => (
                                  <option key={inv._id} value={inv._id}>
                                    {inv.itemName} ({inv.purchaseUnit})
                                  </option>
                                ))}
                              </select>
                              {row.rawName && !row.inventoryId && (
                                <div style={{ fontSize: 11, color: '#d97706', marginTop: 3 }}>OCR: "{row.rawName}"</div>
                              )}
                            </td>
                            <td style={{ padding: '7px 6px' }}>
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                className="inv-input"
                                style={{ padding: '6px 6px', fontSize: 12.5 }}
                                value={row.purchaseQty}
                                onChange={e => handleLineChange(idx, 'purchaseQty', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '7px 6px' }}>
                              <select
                                className="inv-input"
                                style={{ padding: '6px 6px', fontSize: 12.5 }}
                                value={row.purchaseUnit}
                                onChange={e => handleLineChange(idx, 'purchaseUnit', e.target.value)}
                              >
                                {PURCHASE_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                            </td>
                            <td style={{ padding: '7px 6px' }}>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="inv-input"
                                style={{ padding: '6px 6px', fontSize: 12.5 }}
                                value={row.ratePerPurchaseUnit}
                                onChange={e => handleLineChange(idx, 'ratePerPurchaseUnit', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '7px 6px' }}>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                className="inv-input"
                                style={{ padding: '6px 6px', fontSize: 12.5 }}
                                value={row.lineTotal}
                                onChange={e => handleLineChange(idx, 'lineTotal', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '7px 6px' }}>
                              <input
                                type="date"
                                className="inv-input"
                                style={{ padding: '6px 6px', fontSize: 12 }}
                                value={row.expiresAt}
                                onChange={e => handleLineChange(idx, 'expiresAt', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '7px 4px', textAlign: 'center' }}>
                              {lines.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setLines(prev => prev.filter((_, i) => i !== idx))}
                                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ padding: '8px 12px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={handleAddLine}>
                        <Plus size={14} /> Add Line Item
                      </button>
                      <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: 12, color: '#2563eb' }} onClick={() => setShowQuickItem(s => !s)}>
                        <Plus size={14} /> New Inventory Item
                      </button>
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                      Bill Total: ₹{billTotal.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {showQuickItem && (
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 10, display: 'grid', gridTemplateColumns: '1.6fr 0.8fr 0.8fr 0.8fr auto', gap: 8, alignItems: 'center' }}>
                    <input className="inv-input" placeholder="New Item Name *" value={newInvName} onChange={e => setNewInvName(e.target.value)} />
                    <select className="inv-input" value={newInvBaseUnit} onChange={e => {
                      const bu = e.target.value;
                      setNewInvBaseUnit(bu);
                      if (bu === 'ml') { setNewInvPurchaseUnit('Ltr'); setNewInvFactor('1000'); }
                      else if (bu === 'g') { setNewInvPurchaseUnit('Kg'); setNewInvFactor('1000'); }
                      else { setNewInvPurchaseUnit('pcs'); setNewInvFactor('1'); }
                    }}>
                      <option value="g">g</option>
                      <option value="ml">ml</option>
                      <option value="pcs">pcs</option>
                    </select>
                    <select className="inv-input" value={newInvPurchaseUnit} onChange={e => setNewInvPurchaseUnit(e.target.value)}>
                      {['Kg', 'Ltr', 'Packet', 'Box', 'Tray', 'Crate', 'Tin', 'pcs'].map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                    <input type="number" step="0.01" className="inv-input" placeholder="Factor" title="1 Purchase Unit = ? Base Units" value={newInvFactor} onChange={e => setNewInvFactor(e.target.value)} />
                    <button type="button" className="inv-btn inv-btn-primary" onClick={handleCreateQuickItem}>Save</button>
                  </div>
                )}

                {/* Payment Method & Supplier Khata Allocation */}
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>Payment Method & Khata Allocation</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {[
                        { id: 'Cash', label: 'Cash' },
                        { id: 'UPI', label: 'UPI' },
                        { id: 'Khata', label: 'Add to Vendor Khata (Udhari)' },
                        { id: 'Split', label: 'Split / Advance' }
                      ].map(pm => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMode(pm.id)}
                          style={{
                            padding: '6px 11px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: paymentMode === pm.id ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
                            background: paymentMode === pm.id ? '#fef2f2' : '#ffffff',
                            color: paymentMode === pm.id ? '#b91c1c' : '#475569'
                          }}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(paymentMode === 'Split' || paymentMode === 'Cash' || paymentMode === 'UPI') && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10, marginBottom: 10 }}>
                      <div>
                        <label className="inv-label">Amount Paid Now (₹) — Can exceed bill for Advance</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="inv-input"
                          value={paidAmount}
                          onChange={e => setPaidAmount(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="inv-label">Notes / Reference</label>
                        <input
                          type="text"
                          className="inv-input"
                          placeholder="e.g. GPay ref or mandi notes"
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  <div style={{
                    background: newBalance > prevBalance ? '#fef2f2' : '#ecfdf5',
                    border: `1px solid ${newBalance > prevBalance ? '#fecaca' : '#a7f3d0'}`,
                    borderRadius: 8,
                    padding: '9px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12.5
                  }}>
                    <span style={{ color: '#334155' }}>
                      Previous Balance: <strong>₹{prevBalance.toLocaleString('en-IN')}</strong> + This Bill: <strong>₹{billTotal.toLocaleString('en-IN')}</strong> − Paid Now: <strong>₹{effectivePaidNum.toLocaleString('en-IN')}</strong>
                    </span>
                    <span style={{ fontWeight: 800, color: newBalance >= 0 ? '#b91c1c' : '#047857' }}>
                      {newBalance >= 0
                        ? `New Vendor Due: ₹${newBalance.toLocaleString('en-IN')}`
                        : `Advance Credit: ₹${Math.abs(newBalance).toLocaleString('en-IN')}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="inv-modal-footer">
            <button type="button" className="inv-btn" onClick={onClose} disabled={isSaving}>Cancel</button>
            <button type="submit" className="inv-btn inv-btn-primary" disabled={isSaving}>
              <CheckCircle2 size={15} />
              {isSaving ? 'Updating Stock & Khata...' : 'Verify & Update Stock Instantly'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
