import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Flame, Plus, Clock, CheckCircle2, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { API_URL } from '../../config/api';
import InvPagination from './InvPagination';
import './InventorySuite.css';

/**
 * Kitchen Pre-Batching (Sub-Recipes) & Day-End Leftover Reconcile Hub.
 * 1) Define Pre-Batch formula (e.g. 100 Dough Balls = 15kg Maida + 200g Yeast + 500ml Oil)
 * 2) Produce Morning Batch with custom shelf-life expiry (hours)
 * 3) Day-End Reconcile active chiller batches -> Mark Wastage or Carry Forward
 */
export default function SubRecipeBatchHub({ inventoryItems = [], onRefreshInventory }) {
  const [subRecipes, setSubRecipes] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create Sub-Recipe form state
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [semiItemId, setSemiItemId] = useState('');
  const [yieldQty, setYieldQty] = useState('100');
  const [yieldUnit, setYieldUnit] = useState('pcs');
  const [shelfLifeHours, setShelfLifeHours] = useState('24');
  const [rawIngredients, setRawIngredients] = useState([{ inventoryId: '', quantityInBaseUnit: '' }]);

  // Produce Batch modal/row state
  const [producingId, setProducingId] = useState(null);
  const [multiplier, setMultiplier] = useState('1');
  const [customHours, setCustomHours] = useState('');

  // Pagination
  const [srPage, setSrPage] = useState(1);
  const [batchPage, setBatchPage] = useState(1);
  const PAGE_SIZE = 6;

  const paginatedSubRecipes = useMemo(() => {
    const start = (srPage - 1) * PAGE_SIZE;
    return subRecipes.slice(start, start + PAGE_SIZE);
  }, [subRecipes, srPage]);

  const paginatedBatches = useMemo(() => {
    const start = (batchPage - 1) * PAGE_SIZE;
    return batches.slice(start, start + PAGE_SIZE);
  }, [batches, batchPage]);

  const semiItems = inventoryItems.filter(i => i.isSemiFinished || i.category === 'Semi-Finished');
  const rawPool = inventoryItems.filter(i => !i.isSemiFinished);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const [srRes, bRes] = await Promise.all([
        axios.get(`${API_URL}/inventory/sub-recipes`, { headers: { 'x-auth-token': token } }),
        axios.get(`${API_URL}/inventory/batches?onlySemiFinished=true`, { headers: { 'x-auth-token': token } })
      ]);
      setSubRecipes(srRes.data?.subRecipes || []);
      setBatches(bRes.data?.batches || []);
    } catch (err) {
      toast.error('Failed to load sub-recipes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubRecipe = async (e) => {
    e.preventDefault();
    const validRaw = rawIngredients.filter(r => r.inventoryId && Number(r.quantityInBaseUnit) > 0);
    if (!name.trim() || !semiItemId || validRaw.length === 0) {
      toast.error('Fill formula name, semi-finished target item, and at least one raw ingredient');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/inventory/sub-recipes`, {
        name: name.trim(),
        inventoryItemId: semiItemId,
        yieldQuantity: Number(yieldQty) || 1,
        yieldUnit,
        shelfLifeHours: Number(shelfLifeHours) || 24,
        rawIngredients: validRaw.map(r => ({
          inventoryId: r.inventoryId,
          quantityInBaseUnit: Number(r.quantityInBaseUnit)
        }))
      }, { headers: { 'x-auth-token': token } });
      toast.success('Sub-Recipe formula saved!');
      setShowCreate(false);
      setName('');
      setRawIngredients([{ inventoryId: '', quantityInBaseUnit: '' }]);
      loadData();
      if (onRefreshInventory) onRefreshInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save sub-recipe');
    }
  };

  const handleDeleteSubRecipe = async (sr) => {
    if (!window.confirm(`Delete pre-batch formula "${sr.name}"?`)) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/inventory/sub-recipes/${sr._id}`, {
        headers: { 'x-auth-token': token }
      });
      toast.success('Sub-recipe formula deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete formula');
    }
  };

  const handleProduce = async (sr) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/inventory/produce-batch`, {
        subRecipeId: sr._id,
        multiplier: Number(multiplier) || 1,
        customShelfLifeHours: customHours ? Number(customHours) : sr.shelfLifeHours
      }, { headers: { 'x-auth-token': token } });
      toast.success(`Produced batch for ${sr.name}!`);
      setProducingId(null);
      setMultiplier('1');
      setCustomHours('');
      loadData();
      if (onRefreshInventory) onRefreshInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Batch production failed');
    }
  };

  const handleReconcile = async (batch, action) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/inventory/day-end-reconcile`, {
        batchId: batch._id,
        action,
        extendHours: 24,
        reason: action === 'WASTAGE'
          ? `Day-end leftover wastage (${batch.batchCode})`
          : `Carried forward in chiller (${batch.batchCode})`
      }, { headers: { 'x-auth-token': token } });
      toast.success(action === 'WASTAGE' ? 'Leftover marked as Wastage & logged in Z-Report' : 'Batch carried forward for tomorrow!');
      loadData();
      if (onRefreshInventory) onRefreshInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reconciliation failed');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Simple 3-Step Workflow Explainer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#2563eb' }}>1. MAKE FORMULA</div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Set raw items needed for 1 batch.</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#d97706' }}>2. PREPARE BATCH</div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Cuts raw stock &amp; adds ready prep.</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#059669' }}>3. NIGHT CHECK</div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Save fresh leftovers or mark waste.</div>
        </div>
      </div>

      {/* Section 1: Define & Produce Morning Batches */}
      <div className="inv-card">
        <div className="inv-tabs-bar">
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={17} color="#f59e0b" />
              Prep Formulas
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              Prep dough, sauces &amp; bases in bulk
            </p>
          </div>
          <button type="button" className="inv-btn inv-btn-primary" onClick={() => setShowCreate(s => !s)}>
            <Plus size={15} /> {showCreate ? 'Close' : 'New Formula'}
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreateSubRecipe} style={{ padding: 18, background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.4fr 0.7fr 0.7fr 0.8fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label className="inv-label">Formula Name *</label>
                <input className="inv-input" placeholder="e.g. Neapolitan Dough 100-Batch" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="inv-label">Output Semi-Finished Item *</label>
                <select className="inv-input" value={semiItemId} onChange={e => {
                  setSemiItemId(e.target.value);
                  const found = inventoryItems.find(x => x._id === e.target.value);
                  if (found) setYieldUnit(found.baseUnit);
                }}>
                  <option value="">Select semi-finished stock...</option>
                  {(semiItems.length > 0 ? semiItems : inventoryItems).map(it => (
                    <option key={it._id} value={it._id}>{it.itemName} ({it.baseUnit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="inv-label">Yield Qty</label>
                <input type="number" step="0.01" className="inv-input" value={yieldQty} onChange={e => setYieldQty(e.target.value)} />
              </div>
              <div>
                <label className="inv-label">Unit</label>
                <select className="inv-input" value={yieldUnit} onChange={e => setYieldUnit(e.target.value)}>
                  <option value="pcs">pcs</option>
                  <option value="ml">ml</option>
                  <option value="g">g</option>
                </select>
              </div>
              <div>
                <label className="inv-label">Expiry (Hours)</label>
                <input type="number" min="1" className="inv-input" value={shelfLifeHours} onChange={e => setShelfLifeHours(e.target.value)} />
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label className="inv-label">Raw Ingredients Consumed per 1x Batch (Base Units: g / ml / pcs)</label>
              {rawIngredients.map((row, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                  <select
                    className="inv-input"
                    value={row.inventoryId}
                    onChange={e => setRawIngredients(prev => prev.map((r, i) => i === idx ? { ...r, inventoryId: e.target.value } : r))}
                  >
                    <option value="">Select Raw Material...</option>
                    {rawPool.map(r => (
                      <option key={r._id} value={r._id}>{r.itemName} (in {r.baseUnit})</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    className="inv-input"
                    style={{ maxWidth: 160 }}
                    placeholder="Qty in base unit"
                    value={row.quantityInBaseUnit}
                    onChange={e => setRawIngredients(prev => prev.map((r, i) => i === idx ? { ...r, quantityInBaseUnit: e.target.value } : r))}
                  />
                  {rawIngredients.length > 1 && (
                    <button type="button" className="inv-btn" onClick={() => setRawIngredients(prev => prev.filter((_, i) => i !== idx))}>
                      <Trash2 size={14} color="#dc2626" />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="inv-btn" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => setRawIngredients(prev => [...prev, { inventoryId: '', quantityInBaseUnit: '' }])}>
                + Add Raw Material
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="inv-btn inv-btn-primary">Save Sub-Recipe Formula</button>
            </div>
          </form>
        )}

        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Sub-Recipe Formula</th>
                <th>Produces</th>
                <th>Raw Inputs</th>
                <th>Default Expiry</th>
                <th>Produce Morning Batch</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b' }}>Loading sub-recipes...</td></tr>
              ) : subRecipes.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 28 }}>No sub-recipe formulas yet. Create semi-finished items (e.g. Pizza Dough Base, House Pizza Sauce) and define formulas here.</td></tr>
              ) : paginatedSubRecipes.map(sr => (
                <tr key={sr._id}>
                  <td style={{ fontWeight: 700 }}>{sr.name}</td>
                  <td>
                    <span className="inv-pill inv-pill-green">+{sr.yieldQuantity} {sr.yieldUnit}</span>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      Current stock: {sr.inventoryItemId?.currentStock || 0} {sr.yieldUnit}
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: '#475569' }}>
                    {(sr.rawIngredients || []).map((ri, k) => (
                      <div key={k}>• {ri.inventoryId?.itemName || 'Item'}: {ri.quantityInBaseUnit} {ri.inventoryId?.baseUnit || ''}</div>
                    ))}
                  </td>
                  <td>
                    <span className="inv-pill inv-pill-blue"><Clock size={12} /> {sr.shelfLifeHours} hrs</span>
                  </td>
                  <td>
                    {producingId === sr._id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            className="inv-input"
                            style={{ width: 68 }}
                            value={multiplier}
                            onChange={e => setMultiplier(e.target.value)}
                            title="Batch multiplier (e.g. 1x, 0.5x, 2x)"
                          />
                          <input
                            type="number"
                            min="1"
                            className="inv-input"
                            style={{ width: 92 }}
                            placeholder={`${sr.shelfLifeHours}h exp`}
                            value={customHours}
                            onChange={e => setCustomHours(e.target.value)}
                            title="Custom shelf-life hours"
                          />
                          <button type="button" className="inv-btn inv-btn-primary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => handleProduce(sr)}>
                            Confirm
                          </button>
                          <button type="button" className="inv-btn" style={{ padding: '6px 8px', fontSize: 12 }} onClick={() => setProducingId(null)}>
                            Cancel
                          </button>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 600 }}>
                          Produces +{(Number(sr.yieldQuantity || 0) * (Number(multiplier) || 1)).toLocaleString('en-IN')} {sr.yieldUnit}
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <button type="button" className="inv-btn inv-btn-ai" onClick={() => setProducingId(sr._id)}>
                          <Flame size={14} /> Produce Batch
                        </button>
                        <button
                          type="button"
                          className="inv-btn"
                          style={{ padding: '6px 8px', color: '#dc2626' }}
                          title="Delete Formula"
                          onClick={() => handleDeleteSubRecipe(sr)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <InvPagination
          totalItems={subRecipes.length}
          currentPage={srPage}
          pageSize={PAGE_SIZE}
          onPageChange={setSrPage}
        />
      </div>

      {/* Section 2: Active Chiller Batches & Day-End Leftover Reconcile */}
      <div className="inv-card">
        <div className="inv-tabs-bar">
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <RefreshCw size={16} color="#2563eb" />
              Active Pre-Batches & Day-End Leftover Reconcile
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              At closing, mark expired leftovers as Wastage (logs financial loss to Z-Report) or Carry Forward
            </p>
          </div>
        </div>

        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Batch Code & Item</th>
                <th>Remaining Qty</th>
                <th>Cost / Unit</th>
                <th>Expires At</th>
                <th>Night Reconciliation Action</th>
              </tr>
            </thead>
            <tbody>
              {batches.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>No active pre-batches remaining right now.</td></tr>
              ) : paginatedBatches.map(b => {
                const expMs = b.expiresAt ? new Date(b.expiresAt).getTime() : null;
                const isExpired = expMs && expMs < Date.now();
                const isExpiringSoon = expMs && !isExpired && (expMs - Date.now()) <= 6 * 3600000;
                return (
                  <tr key={b._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{b.inventoryId?.itemName || 'Pre-Batch'}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.batchCode} • {new Date(b.producedAt).toLocaleString('en-IN')}</div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{b.remainingQty} {b.inventoryId?.baseUnit || ''}</td>
                    <td>₹{Number(b.costPerBaseUnit || 0).toFixed(2)}</td>
                    <td>
                      {b.expiresAt ? (
                        <span className={`inv-pill ${isExpired ? 'inv-pill-red' : (isExpiringSoon ? 'inv-pill-amber' : 'inv-pill-green')}`}>
                          {isExpired ? <AlertTriangle size={12} /> : <Clock size={12} />}
                          {isExpired ? 'Expired: ' : ''}{new Date(b.expiresAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      ) : 'No expiry'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="inv-btn" style={{ padding: '6px 10px', fontSize: 12, color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2' }} onClick={() => handleReconcile(b, 'WASTAGE')}>
                          <Trash2 size={13} /> Mark Wastage
                        </button>
                        <button type="button" className="inv-btn" style={{ padding: '6px 10px', fontSize: 12, color: '#047857', borderColor: '#a7f3d0', background: '#ecfdf5' }} onClick={() => handleReconcile(b, 'CARRY_FORWARD')}>
                          <CheckCircle2 size={13} /> Carry Forward (+24h)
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
          totalItems={batches.length}
          currentPage={batchPage}
          pageSize={PAGE_SIZE}
          onPageChange={setBatchPage}
        />
      </div>
    </div>
  );
}
