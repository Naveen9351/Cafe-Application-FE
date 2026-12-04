import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { PackageCheck, Plus, Trash2, Layers, Sparkles } from 'lucide-react';
import { API_URL } from '../../config/api';

/**
 * Screen 4: Inventory & Recipe Tracking (Dineviq Smart BOM) Drawer Section.
 * Embedded inside AdminPanel.js Add/Edit Menu Item Drawer right below Variants/Image.
 */
export default function MenuRecipeDrawerSection({
  menuItemId,
  basePrice = 0,
  variants = [],
  addons = [],
  value,
  onChange
}) {
  const [inventoryList, setInventoryList] = useState([]);
  const [activeVariant, setActiveVariant] = useState('Default');
  const [expandedFallbackIdx, setExpandedFallbackIdx] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    axios.get(`${API_URL}/inventory`, { headers: { 'x-auth-token': token } })
      .then(res => setInventoryList(res.data?.items || []))
      .catch(() => {});
  }, []);

  const validVariants = useMemo(() => {
    const cleaned = (variants || []).filter(v => v.name && v.name.trim());
    return cleaned.length > 0
      ? cleaned.map(v => ({ name: v.name.trim(), price: Number(v.price) || Number(basePrice) || 0 }))
      : [{ name: 'Default', price: Number(basePrice) || 0 }];
  }, [variants, basePrice]);

  useEffect(() => {
    if (!validVariants.some(v => v.name === activeVariant)) {
      setActiveVariant(validVariants[0]?.name || 'Default');
    }
  }, [validVariants, activeVariant]);

  const invById = useMemo(() => {
    const m = new Map();
    inventoryList.forEach(i => m.set(String(i._id), i));
    return m;
  }, [inventoryList]);

  const currentMap = value || {};
  const activeConfig = currentMap[activeVariant] || {
    variantName: activeVariant,
    trackingEnabled: false,
    auto86Enabled: true,
    itemType: 'recipe',
    directInventoryId: '',
    directQuantity: 1,
    ingredients: [],
    addonRules: []
  };

  const updateActive = (patch) => {
    const next = {
      ...currentMap,
      [activeVariant]: { ...activeConfig, variantName: activeVariant, ...patch }
    };
    onChange(next);
  };

  const isAnyTrackingOn = Object.values(currentMap).some(c => c?.trackingEnabled) || activeConfig.trackingEnabled;

  const toggleMasterTracking = (checked) => {
    const next = { ...currentMap };
    validVariants.forEach(v => {
      const existing = next[v.name] || {
        variantName: v.name,
        auto86Enabled: true,
        itemType: 'recipe',
        directInventoryId: '',
        directQuantity: 1,
        ingredients: [],
        addonRules: []
      };
      next[v.name] = { ...existing, variantName: v.name, trackingEnabled: checked };
    });
    onChange(next);
  };

  const activeVariantPrice = validVariants.find(v => v.name === activeVariant)?.price || Number(basePrice) || 0;

  const productionCost = useMemo(() => {
    if (!activeConfig.trackingEnabled) return 0;
    if (activeConfig.itemType === 'direct_retail') {
      const inv = invById.get(String(activeConfig.directInventoryId));
      return Math.round(((Number(inv?.avgCostPerBaseUnit) || 0) * (Number(activeConfig.directQuantity) || 1)) * 100) / 100;
    }
    const sum = (activeConfig.ingredients || []).reduce((acc, ing) => {
      const inv = invById.get(String(ing.inventoryId));
      return acc + (Number(inv?.avgCostPerBaseUnit) || 0) * (Number(ing.quantityInBaseUnit) || 0);
    }, 0);
    return Math.round(sum * 100) / 100;
  }, [activeConfig, invById]);

  const foodCostPct = activeVariantPrice > 0 ? Math.round((productionCost / activeVariantPrice) * 1000) / 10 : 0;
  const grossMarginPct = Math.max(0, Math.round((100 - foodCostPct) * 10) / 10);
  const profitPerDish = Math.round((activeVariantPrice - productionCost) * 100) / 100;

  const handleAddIngredient = () => {
    const first = inventoryList[0];
    updateActive({
      ingredients: [
        ...(activeConfig.ingredients || []),
        {
          inventoryId: first?._id || '',
          quantityInBaseUnit: 1,
          unit: first?.baseUnit || 'g',
          enableSmartFallback: false,
          fallbackIngredients: []
        }
      ]
    });
  };

  const updateIngredient = (idx, patch) => {
    const list = (activeConfig.ingredients || []).map((row, i) => {
      if (i !== idx) return row;
      const updated = { ...row, ...patch };
      if (patch.inventoryId) {
        const inv = invById.get(String(patch.inventoryId));
        if (inv) updated.unit = inv.baseUnit;
      }
      return updated;
    });
    updateActive({ ingredients: list });
  };

  const addFallbackLine = (ingIdx) => {
    const firstRaw = inventoryList.find(i => !i.isSemiFinished) || inventoryList[0];
    const list = (activeConfig.ingredients || []).map((row, i) => {
      if (i !== ingIdx) return row;
      return {
        ...row,
        enableSmartFallback: true,
        fallbackIngredients: [
          ...(row.fallbackIngredients || []),
          { inventoryId: firstRaw?._id || '', quantityInBaseUnit: 100, unit: firstRaw?.baseUnit || 'g' }
        ]
      };
    });
    updateActive({ ingredients: list });
  };

  const addAddonRule = () => {
    const first = inventoryList[0];
    const defaultAddonName = (addons && addons[0]?.name) || '';
    updateActive({
      addonRules: [
        ...(activeConfig.addonRules || []),
        {
          addonName: defaultAddonName,
          mode: 'add',
          replaceInventoryId: '',
          inventoryId: first?._id || '',
          quantityInBaseUnit: 10,
          unit: first?.baseUnit || 'g'
        }
      ]
    });
  };

  return (
    <div style={{
      background: '#f8fafc',
      border: '1.5px solid #bfdbfe',
      borderRadius: '14px',
      padding: '14px',
      marginTop: '12px',
      marginBottom: '12px'
    }}>
      {/* Header & Master Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isAnyTrackingOn ? 12 : 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PackageCheck size={15} />
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
            Inventory & Recipe Tracking (Dineviq Smart BOM)
          </span>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
          <span>Track Stock</span>
          <input
            type="checkbox"
            checked={Boolean(isAnyTrackingOn)}
            onChange={e => toggleMasterTracking(e.target.checked)}
          />
        </label>
      </div>

      {isAnyTrackingOn && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Direct Retail vs Kitchen Recipe Switch */}
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>How is this item stocked &amp; deducted?</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { id: 'direct_retail', label: 'Packaged / Direct Item (1 Can, 1 Bottle)' },
                { id: 'recipe', label: 'Kitchen Recipe (Made from Ingredients)' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateActive({ itemType: t.id, trackingEnabled: true })}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: activeConfig.itemType === t.id ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    background: activeConfig.itemType === t.id ? '#eff6ff' : '#ffffff',
                    color: activeConfig.itemType === t.id ? '#1d4ed8' : '#475569'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Variant Tabs */}
          {validVariants.length > 1 && (
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Variant Recipe Mapping</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {validVariants.map(v => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => setActiveVariant(v.name)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: activeVariant === v.name ? '1px solid #2563eb' : '1px solid #cbd5e1',
                      background: activeVariant === v.name ? '#2563eb' : '#ffffff',
                      color: activeVariant === v.name ? '#ffffff' : '#334155'
                    }}
                  >
                    {v.name} • ₹{v.price}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Direct Retail Picker OR Multi-Ingredient BOM */}
          {activeConfig.itemType === 'direct_retail' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: 8, background: '#fff', padding: 10, borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Linked Inventory Item</label>
                <select
                  value={activeConfig.directInventoryId || ''}
                  onChange={e => updateActive({ directInventoryId: e.target.value, trackingEnabled: true })}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                >
                  <option value="">Select item (e.g. Red Bull Can)...</option>
                  {inventoryList.map(i => (
                    <option key={i._id} value={i._id}>{i.itemName} ({i.baseUnit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Qty Deducted / Sale</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={activeConfig.directQuantity || 1}
                  onChange={e => updateActive({ directQuantity: Number(e.target.value) || 1 })}
                  style={{ width: '100%', padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12.5 }}
                />
              </div>
            </div>
          ) : (
            <div style={{ background: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: 10 }}>
              {(activeConfig.ingredients || []).map((ing, idx) => {
                const inv = invById.get(String(ing.inventoryId));
                const lineCost = Math.round(((Number(inv?.avgCostPerBaseUnit) || 0) * (Number(ing.quantityInBaseUnit) || 0)) * 100) / 100;
                const isFbOpen = expandedFallbackIdx === idx || (ing.fallbackIngredients && ing.fallbackIngredients.length > 0);
                return (
                  <div key={idx} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: 8, marginBottom: 8 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) 72px 34px 58px auto', gap: 6, alignItems: 'center' }}>
                      <select
                        value={ing.inventoryId}
                        onChange={e => updateIngredient(idx, { inventoryId: e.target.value })}
                        style={{ minWidth: 0, width: '100%', padding: '6px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12 }}
                      >
                        <option value="">Select ingredient...</option>
                        {inventoryList.map(i => (
                          <option key={i._id} value={i._id}>
                            {i.itemName} {i.isSemiFinished ? '(Sub)' : ''} [{i.baseUnit}]
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={ing.quantityInBaseUnit}
                        onChange={e => updateIngredient(idx, { quantityInBaseUnit: Number(e.target.value) || 0 })}
                        style={{ minWidth: 0, width: '100%', padding: '6px 8px', borderRadius: 7, border: '1px solid #cbd5e1', fontSize: 12 }}
                      />
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>{inv?.baseUnit || ing.unit}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>₹{lineCost.toFixed(2)}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          title="Smart Fallback when pre-batch runs out"
                          onClick={() => setExpandedFallbackIdx(expandedFallbackIdx === idx ? null : idx)}
                          style={{
                            padding: '4px 6px',
                            borderRadius: 6,
                            border: '1px solid #cbd5e1',
                            background: ing.enableSmartFallback ? '#eff6ff' : '#fff',
                            color: ing.enableSmartFallback ? '#2563eb' : '#64748b',
                            fontSize: 10.5,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Layers size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateActive({ ingredients: activeConfig.ingredients.filter((_, i) => i !== idx) })}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 4 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {isFbOpen && (
                      <div style={{ marginTop: 6, marginLeft: 12, padding: 8, background: '#f8fafc', borderRadius: 8, border: '1px dashed #93c5fd' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <label style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(ing.enableSmartFallback)}
                              onChange={e => updateIngredient(idx, { enableSmartFallback: e.target.checked })}
                            />
                            Smart Fallback (if {inv?.itemName || 'pre-batch'} hits 0, deduct raw materials instead)
                          </label>
                          <button type="button" onClick={() => addFallbackLine(idx)} style={{ fontSize: 11, color: '#2563eb', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}>
                            + Add Fallback Raw
                          </button>
                        </div>
                        {(ing.fallbackIngredients || []).map((fb, fbIdx) => {
                          const fbInv = invById.get(String(fb.inventoryId));
                          return (
                            <div key={fbIdx} style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                              <select
                                value={fb.inventoryId}
                                onChange={e => {
                                  const fInv = invById.get(String(e.target.value));
                                  const nextFb = (ing.fallbackIngredients || []).map((r, k) => k === fbIdx ? { ...r, inventoryId: e.target.value, unit: fInv?.baseUnit || r.unit } : r);
                                  updateIngredient(idx, { fallbackIngredients: nextFb });
                                }}
                                style={{ flex: 1, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                              >
                                {inventoryList.map(i => <option key={i._id} value={i._id}>{i.itemName} ({i.baseUnit})</option>)}
                              </select>
                              <input
                                type="number"
                                step="0.01"
                                value={fb.quantityInBaseUnit}
                                onChange={e => {
                                  const nextFb = (ing.fallbackIngredients || []).map((r, k) => k === fbIdx ? { ...r, quantityInBaseUnit: Number(e.target.value) || 0 } : r);
                                  updateIngredient(idx, { fallbackIngredients: nextFb });
                                }}
                                style={{ width: 70, padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                              />
                              <span style={{ fontSize: 11, color: '#64748b' }}>{fbInv?.baseUnit || fb.unit}</span>
                              <button
                                type="button"
                                onClick={() => updateIngredient(idx, { fallbackIngredients: (ing.fallbackIngredients || []).filter((_, k) => k !== fbIdx) })}
                                style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleAddIngredient}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: 8,
                  border: '1px dashed #93c5fd',
                  background: '#eff6ff',
                  color: '#2563eb',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Add Ingredient / Sub-Recipe
              </button>

              {/* Hidden Add-on / Modifier Mapping (Never printed on customer receipt) */}
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={12} color="#7c3aed" /> Add-on / Modifier Stock Rules (Hidden from Receipt)
                  </span>
                  <button type="button" onClick={addAddonRule} style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                    + Map Add-on
                  </button>
                </div>
                {(activeConfig.addonRules || []).map((rule, rIdx) => (
                  <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.7fr 1.1fr 0.55fr auto', gap: 5, alignItems: 'center', marginBottom: 5 }}>
                    <input
                      type="text"
                      placeholder="Add-on name (e.g. Extra Shot)"
                      value={rule.addonName}
                      onChange={e => {
                        const next = (activeConfig.addonRules || []).map((r, k) => k === rIdx ? { ...r, addonName: e.target.value } : r);
                        updateActive({ addonRules: next });
                      }}
                      style={{ padding: '5px 7px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                    />
                    <select
                      value={rule.mode}
                      onChange={e => {
                        const next = (activeConfig.addonRules || []).map((r, k) => k === rIdx ? { ...r, mode: e.target.value } : r);
                        updateActive({ addonRules: next });
                      }}
                      style={{ padding: '5px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                    >
                      <option value="add">Add (+)</option>
                      <option value="replace">Replace</option>
                    </select>
                    <select
                      value={rule.inventoryId}
                      onChange={e => {
                        const rInv = invById.get(String(e.target.value));
                        const next = (activeConfig.addonRules || []).map((r, k) => k === rIdx ? { ...r, inventoryId: e.target.value, unit: rInv?.baseUnit || r.unit } : r);
                        updateActive({ addonRules: next });
                      }}
                      style={{ padding: '5px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                    >
                      {inventoryList.map(i => <option key={i._id} value={i._id}>{i.itemName} ({i.baseUnit})</option>)}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      value={rule.quantityInBaseUnit}
                      onChange={e => {
                        const next = (activeConfig.addonRules || []).map((r, k) => k === rIdx ? { ...r, quantityInBaseUnit: Number(e.target.value) || 0 } : r);
                        updateActive({ addonRules: next });
                      }}
                      style={{ padding: '5px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 11.5 }}
                    />
                    <button
                      type="button"
                      onClick={() => updateActive({ addonRules: (activeConfig.addonRules || []).filter((_, k) => k !== rIdx) })}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Cost & Margin Summary Card */}
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Production Cost</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>₹{productionCost.toFixed(2)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Selling Price</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>₹{activeVariantPrice.toFixed(2)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Food Cost %</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: foodCostPct <= 35 ? '#059669' : '#d97706' }}>{foodCostPct}%</div>
              </div>
            </div>
            <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
              <span style={{ background: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>
                Healthy {grossMarginPct}% Gross Margin
              </span>
              <span style={{ fontWeight: 700, color: '#334155' }}>Profit: ₹{profitPerDish.toFixed(2)} / dish</span>
            </div>
          </div>

          {/* Auto-Lock Switch */}
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 12px', fontSize: 12, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
            <span>Auto-Lock on QR Menu & POS when ingredient hits 0 stock</span>
            <input
              type="checkbox"
              checked={activeConfig.auto86Enabled !== false}
              onChange={e => updateActive({ auto86Enabled: e.target.checked })}
            />
          </label>
        </div>
      )}
    </div>
  );
}
