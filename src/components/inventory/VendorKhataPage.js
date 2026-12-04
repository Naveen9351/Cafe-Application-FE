import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Truck, Package, Plus, Search } from 'lucide-react';
import { API_URL } from '../../config/api';
import SupplierKhataPanel from './SupplierKhataPanel';
import './InventorySuite.css';

/**
 * Dedicated Vendor / Supplier Khata (Udhari) Page.
 * Completely separated from Customer Khata so staff & owners never confuse receivables vs payables.
 */
export default function VendorKhataPage({ onNavigateToInventory }) {
  const [suppliers, setSuppliers] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [openAddSignal, setOpenAddSignal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchInventory = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/inventory`, {
        headers: { 'x-auth-token': token }
      });
      setInventoryItems(res.data?.items || []);
    } catch {
      // Non-blocking: + Bill modal still opens with available items
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const kpis = useMemo(() => {
    let totalPayable = 0;
    let totalAdvance = 0;
    let vendorsWithDue = 0;
    let totalPurchases = 0;

    suppliers.forEach(s => {
      const bal = Number(s.currentBalance) || 0;
      if (bal > 0) {
        totalPayable += bal;
        vendorsWithDue += 1;
      } else if (bal < 0) {
        totalAdvance += Math.abs(bal);
      }
      totalPurchases += Number(s.totalPurchases) || 0;
    });

    return {
      totalPayable: Math.round(totalPayable * 100) / 100,
      totalAdvance: Math.round(totalAdvance * 100) / 100,
      vendorsWithDue,
      totalVendors: suppliers.length,
      totalPurchases: Math.round(totalPurchases * 100) / 100
    };
  }, [suppliers]);

  return (
    <div className="inv-page">
      {/* Page Header — Single Clean Row */}
      <div className="inv-topbar">
        <div className="inv-brand">
          <div className="inv-brand-icon" style={{ background: '#dc2626' }}>
            <Truck size={18} />
          </div>
          <h2 className="inv-title">Vendor Khata</h2>
        </div>

        <div className="inv-search-box">
          <Search size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="inv-search-input"
            placeholder="Search vendor name, phone, category..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="inv-actions-row">
          {onNavigateToInventory && (
            <button type="button" className="inv-btn" onClick={onNavigateToInventory}>
              <Package size={15} color="#2563eb" /> Inventory
            </button>
          )}
          <button type="button" className="inv-btn inv-btn-primary" onClick={() => setOpenAddSignal(true)}>
            <Plus size={15} /> Add Vendor
          </button>
        </div>
      </div>

      {/* Vendor-Specific KPI Cards */}
      <div className="inv-kpi-grid">
        <div className="inv-kpi-card" style={{ borderColor: kpis.totalPayable > 0 ? '#fecaca' : '#e2e8f0', background: kpis.totalPayable > 0 ? '#fef2f2' : '#ffffff' }}>
          <div className="inv-kpi-label" style={{ color: kpis.totalPayable > 0 ? '#b91c1c' : '#64748b' }}>
            You Owe
          </div>
          <div className="inv-kpi-value" style={{ color: kpis.totalPayable > 0 ? '#dc2626' : '#0f172a' }}>
            ₹{kpis.totalPayable.toLocaleString('en-IN')}
          </div>
          <div className="inv-kpi-sub">
            <span>{kpis.vendorsWithDue} vendor(s) pending</span>
          </div>
        </div>

        <div className="inv-kpi-card" style={{ borderColor: kpis.totalAdvance > 0 ? '#a7f3d0' : '#e2e8f0', background: kpis.totalAdvance > 0 ? '#ecfdf5' : '#ffffff' }}>
          <div className="inv-kpi-label" style={{ color: kpis.totalAdvance > 0 ? '#047857' : '#64748b' }}>
            Advance Paid
          </div>
          <div className="inv-kpi-value" style={{ color: kpis.totalAdvance > 0 ? '#059669' : '#0f172a' }}>
            ₹{kpis.totalAdvance.toLocaleString('en-IN')}
          </div>
          <div className="inv-kpi-sub">
            <span>Credit with vendors</span>
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Vendors</div>
          <div className="inv-kpi-value">{kpis.totalVendors}</div>
          <div className="inv-kpi-sub">
            <span>{kpis.vendorsWithDue} pending • {Math.max(0, kpis.totalVendors - kpis.vendorsWithDue)} clear</span>
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Total Purchases</div>
          <div className="inv-kpi-value">₹{kpis.totalPurchases.toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub">
            <span>From stock bills</span>
          </div>
        </div>
      </div>

      {/* Vendor Table & Modals */}
      <SupplierKhataPanel
        inventoryItems={inventoryItems}
        searchQuery={searchQuery}
        hideHeaderSearch
        onSuppliersLoaded={setSuppliers}
        externalOpenAdd={openAddSignal}
        onExternalAddHandled={() => setOpenAddSignal(false)}
        onAfterInward={fetchInventory}
      />
    </div>
  );
}
