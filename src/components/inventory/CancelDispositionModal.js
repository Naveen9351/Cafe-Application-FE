import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import './InventorySuite.css';

/**
 * Granular Item-by-Item Cancellation Disposition Modal.
 * For orders already in kitchen (preparing/ready/served), staff chooses per item:
 * - RESTORE: Sealed/unopened/unprepared -> Restored back to shelf inventory
 * - WASTAGE: Already cooked/steamed/fried -> Logged as Kitchen Wastage financial loss
 */
export default function CancelDispositionModal({
  isOpen,
  order,
  onClose,
  onConfirm,
  isSubmitting = false
}) {
  const [dispositions, setDispositions] = useState({});
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!isOpen || !order) return;
    const init = {};
    (order.items || []).forEach((it) => {
      const id = String(it._id || it.id || it.name);
      // Heuristic default: beverages/bottled/non-kitchen direct items default to RESTORE if sealed, otherwise WASTAGE
      const lower = String(it.name || '').toLowerCase();
      const likelySealed = it.isDirect || lower.includes('can') || lower.includes('bottle') || lower.includes('red bull') || lower.includes('coke') || lower.includes('water');
      init[id] = (order.status === 'pending' || !it.inventoryDeducted)
        ? 'RESTORE'
        : (likelySealed ? 'RESTORE' : 'WASTAGE');
    });
    setDispositions(init);
    setReason('');
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const isPendingOnly = order.status === 'pending' && !(order.items || []).some(i => i.inventoryDeducted);
  const items = order.items || [];

  const setAll = (action) => {
    const next = {};
    items.forEach(it => {
      next[String(it._id || it.id || it.name)] = action;
    });
    setDispositions(next);
  };

  const restoreCount = items.filter(it => dispositions[String(it._id || it.id || it.name)] === 'RESTORE').length;
  const wasteCount = items.length - restoreCount;

  const handleConfirm = () => {
    const payload = items.map(it => ({
      orderItemId: it._id,
      action: dispositions[String(it._id || it.id || it.name)] || 'WASTAGE'
    }));
    onConfirm({ itemDispositions: payload, reason: reason.trim() });
  };

  return (
    <div className="inv-modal-backdrop" onClick={onClose}>
      <div className="inv-modal" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="#dc2626" />
              Cancel Order #{order.orderNumber || String(order._id || '').slice(-6)}
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
              Status: <strong>{String(order.status || '').toUpperCase()}</strong>
              {order.paymentStatus === 'paid' && ' • Paid bill will be marked Refunded'}
            </p>
          </div>
          <button type="button" className="inv-btn" style={{ padding: '6px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="inv-modal-body">
          {isPendingOnly ? (
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '12px 14px', fontSize: '13px', color: '#065f46', marginBottom: '14px' }}>
              <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              This order is still <strong>PENDING</strong> (not accepted by kitchen yet). <strong>Zero inventory</strong> was deducted—cancelling will leave shelf stock untouched.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', color: '#475569' }}>
                  Select per item: <strong>Restore to Stock</strong> (unopened) vs <strong>Kitchen Waste</strong> (already cooked)
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => setAll('RESTORE')}>
                    <RotateCcw size={13} color="#059669" /> Restore All
                  </button>
                  <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => setAll('WASTAGE')}>
                    <Trash2 size={13} color="#dc2626" /> Waste All
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: '14px' }}>
                {items.map((it, idx) => {
                  const key = String(it._id || it.id || it.name);
                  const val = dispositions[key] || 'WASTAGE';
                  const notDeducted = !it.inventoryDeducted;
                  return (
                    <div
                      key={key + idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '13.5px', color: '#0f172a' }}>
                          {it.name} × {it.quantity || 1}
                          {it.variant?.name ? <span style={{ color: '#64748b', fontWeight: 500 }}> ({it.variant.name})</span> : null}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: 2 }}>
                          {notDeducted
                            ? 'Not deducted yet (0 stock impact)'
                            : (val === 'RESTORE' ? 'Sealed / unprepared — stock will be restored' : 'Already prepared — logged to Kitchen Wastage')}
                        </div>
                      </div>

                      {!notDeducted && (
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => setDispositions(prev => ({ ...prev, [key]: 'RESTORE' }))}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              border: val === 'RESTORE' ? '1.5px solid #059669' : '1px solid #cbd5e1',
                              background: val === 'RESTORE' ? '#ecfdf5' : '#ffffff',
                              color: val === 'RESTORE' ? '#047857' : '#475569'
                            }}
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => setDispositions(prev => ({ ...prev, [key]: 'WASTAGE' }))}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              border: val === 'WASTAGE' ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
                              background: val === 'WASTAGE' ? '#fef2f2' : '#ffffff',
                              color: val === 'WASTAGE' ? '#b91c1c' : '#475569'
                            }}
                          >
                            Waste
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ background: '#f1f5f9', borderRadius: '9px', padding: '9px 12px', fontSize: '12.5px', color: '#334155', marginBottom: '12px', display: 'flex', justifyContent: 'space-between' }}>
                <span>Restored to Stock: <strong style={{ color: '#059669' }}>{restoreCount} item(s)</strong></span>
                <span>Logged as Wastage: <strong style={{ color: '#dc2626' }}>{wasteCount} item(s)</strong></span>
              </div>
            </>
          )}

          <div>
            <label className="inv-label">Cancellation Reason (Audit Note)</label>
            <input
              type="text"
              className="inv-input"
              placeholder="e.g., Customer left early, Wrong order placed..."
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>
        </div>

        <div className="inv-modal-footer">
          <button type="button" className="inv-btn" onClick={onClose} disabled={isSubmitting}>
            Keep Order
          </button>
          <button type="button" className="inv-btn inv-btn-danger" onClick={handleConfirm} disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : 'Confirm & Finalize Cancellation'}
          </button>
        </div>
      </div>
    </div>
  );
}
