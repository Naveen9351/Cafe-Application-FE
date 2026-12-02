import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import {
  ShoppingBag, Search, Plus, Filter, ArrowUpDown, X, XCircle,
  RefreshCw, Download, CheckCircle2, Clock, Eye, Printer,
  Phone, MessageSquare, IndianRupee, AlertCircle, TrendingUp,
  Receipt, Flame, Check, Utensils, Send, ChevronRight, ShieldCheck,
  Calendar, User, FileSpreadsheet, SlidersHorizontal, RotateCcw, BookOpen
} from 'lucide-react';
import toast, { Toaster, ToastBar } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './OrdersManagement.module.css';
import { API_URL as API } from '../../config/api';
import { printOrderBill } from '../../utils/billPrinter';
import { getWhatsappBillUrl as generateWhatsappBillUrl, openWhatsappBill } from '../../utils/whatsappBillSender';
import { consolidateOrderItems } from '../../utils/orderConsolidation';
import CancelDispositionModal from '../inventory/CancelDispositionModal';
export { consolidateOrderItems };

export default function OrdersManagement({ tenantId, orders = [], onUpdateStatus, onNavigateTab, initialPaymentFilter = 'all' }) {
  const [localOrders, setLocalOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [serverSummary, setServerSummary] = useState(null);
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  // Applied Filter States
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState(initialPaymentFilter || 'all'); // 'all', 'paid', 'unpaid', 'upi', 'cash', 'card', 'khata'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'pending', 'preparing', 'ready', 'completed', 'cancelled'
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'oldest', 'highest_amount', 'lowest_amount'
  const [dateFilter, setDateFilter] = useState('all'); // 'all', 'today', 'yesterday', 'this_week', 'last_7_days', 'this_month', 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef(null);

  // Draft Filter States (Used in Filter Modal - Only applied on clicking "Apply Filter")
  const [draftSearch, setDraftSearch] = useState('');
  const [draftPaymentFilter, setDraftPaymentFilter] = useState(initialPaymentFilter || 'all');
  const [draftStatusFilter, setDraftStatusFilter] = useState('all');
  const [draftSortBy, setDraftSortBy] = useState('newest');
  const [draftDateFilter, setDraftDateFilter] = useState('all');
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');

  // Server-side Pagination State (20 Limit)
  const [ordersPage, setOrdersPage] = useState(1);
  const ordersPageSize = 20;
  const [totalServerOrders, setTotalServerOrders] = useState(0);
  const [totalServerPages, setTotalServerPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);

  // Fetch Orders with Database-wide Pagination & Filtering
  const fetchOrders = useCallback(async (
    page = ordersPage,
    q = search,
    pay = paymentFilter,
    st = statusFilter,
    sort = sortBy,
    dt = dateFilter,
    sDate = startDate,
    eDate = endDate
  ) => {
    setIsLoading(true);
    const token = localStorage.getItem('token');
    try {
      if (token) {
        let url = `${API}/orders?paginate=true&page=${page}&limit=${ordersPageSize}&sortBy=${sort}`;
        if (q && q.trim()) url += `&search=${encodeURIComponent(q.trim())}`;
        if (st && st !== 'all') url += `&status=${encodeURIComponent(st)}`;
        if (dt && dt !== 'all') url += `&range=${encodeURIComponent(dt)}`;
        if (sDate) url += `&startDate=${encodeURIComponent(sDate)}`;
        if (eDate) url += `&endDate=${encodeURIComponent(eDate)}`;
        if (pay && pay !== 'all') {
          if (['upi', 'cash', 'card', 'khata'].includes(pay.toLowerCase())) {
            url += `&paymentMethod=${encodeURIComponent(pay)}`;
          } else {
            url += `&paymentStatus=${encodeURIComponent(pay)}`;
          }
        }

        const res = await axios.get(url, {
          headers: { 'x-auth-token': token }
        });

        if (res.data) {
          if (res.data.summary) {
            setServerSummary(res.data.summary);
          }
          if (res.data.orders && Array.isArray(res.data.orders)) {
            setLocalOrders(res.data.orders);
            setTotalServerOrders(res.data.total || 0);
            setTotalServerPages(res.data.totalPages || 1);
            setIsServerPaginated(true);
            setIsLoading(false);
            return;
          } else if (Array.isArray(res.data)) {
            setLocalOrders(res.data);
            setTotalServerOrders(res.data.length);
            setTotalServerPages(Math.ceil(res.data.length / ordersPageSize) || 1);
            setIsServerPaginated(false);
            setIsLoading(false);
            return;
          }
        }
      }
    } catch (err) {
      console.log('API fetch orders error, falling back to props:', err.message);
    }

    if (orders && Array.isArray(orders)) {
      setLocalOrders(orders);
      setTotalServerOrders(orders.length);
      setTotalServerPages(Math.ceil(orders.length / ordersPageSize) || 1);
      setIsServerPaginated(false);
    }
    setIsLoading(false);
  }, [orders, ordersPageSize, search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate]);

  // Initial load and pagination page-change listener (filters only fire explicitly on Apply Filter click)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      fetchOrders(1, search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate);
      return;
    }
    fetchOrders(ordersPage, search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate);
  }, [ordersPage]);

  // Sync with initialPaymentFilter prop if changed by parent (e.g. Dashboard card click)
  useEffect(() => {
    if (initialPaymentFilter && initialPaymentFilter !== paymentFilter) {
      setPaymentFilter(initialPaymentFilter);
      setDraftPaymentFilter(initialPaymentFilter);
      setOrdersPage(1);
      fetchOrders(1, search, initialPaymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate);
    }
  }, [initialPaymentFilter]);

  // Debounced search when user types in search bar
  useEffect(() => {
    if (isInitialMount.current) return;
    const timer = setTimeout(() => {
      fetchOrders(1, search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Click outside listener for filter popover
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setIsFilterOpen(false);
      }
    };
    if (isFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isFilterOpen]);

  // Sync selectedOrder if orders update in real-time
  useEffect(() => {
    if (selectedOrder) {
      const updated = localOrders.find(o => o._id === selectedOrder._id);
      if (updated) setSelectedOrder(updated);
    }
  }, [localOrders]);

  // Helpers
  const formatCurrency = (val) => `₹${(Number(val) || 0).toLocaleString('en-IN')}`;

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Status Change Handler
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const existing = localOrders.find(o => o._id === orderId);
    if (newStatus === 'cancelled' && existing) {
      setCancelTargetOrder(existing);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      if (token) {
        if (newStatus === 'preparing' && existing?.status === 'pending') {
          await axios.put(`${API}/orders/${orderId}/accept`, {}, {
            headers: { 'x-auth-token': token }
          });
        } else {
          await axios.put(`${API}/orders/${orderId}/status`, { status: newStatus }, {
            headers: { 'x-auth-token': token }
          });
        }
      }
      setLocalOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
      if (onUpdateStatus) onUpdateStatus(orderId, newStatus);
      toast.success(`Order status updated to ${newStatus.toUpperCase()}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleConfirmCancelWithDisposition = async ({ itemDispositions, reason }) => {
    if (!cancelTargetOrder) return;
    setIsCancellingOrder(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(`${API}/orders/${cancelTargetOrder._id}/cancel`, {
        itemDispositions,
        reason
      }, { headers: { 'x-auth-token': token } });
      const updated = res.data?.order;
      setLocalOrders(prev => prev.map(o => o._id === cancelTargetOrder._id ? (updated || { ...o, status: 'cancelled' }) : o));
      if (selectedOrder?._id === cancelTargetOrder._id) {
        setSelectedOrder(updated || { ...cancelTargetOrder, status: 'cancelled' });
      }
      toast.success(`Order cancelled (${res.data?.restoredItemsCount || 0} restored, ₹${res.data?.wastedCost || 0} waste logged)`);
      setCancelTargetOrder(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel order');
    } finally {
      setIsCancellingOrder(false);
    }
  };

  // Export Excel (.xlsx) Feature - Replacing CSV
  const handleExportExcel = () => {
    if (localOrders.length === 0) return toast.error("No order records to export");

    const headers = [
      "Order #",
      "Channel",
      "Table",
      "Customer Name",
      "Phone",
      "Status",
      "Payment Status",
      "Payment Method",
      "Items Count",
      "Items Summary",
      "Subtotal (₹)",
      "Tax (₹)",
      "Total Amount (₹)",
      "Date & Time"
    ];

    const rows = localOrders.map(o => [
      o.orderNumber || o._id?.slice(-5) || '',
      o.orderType || o.channel || 'dine-in',
      o.tableNumber || o.table || '-',
      o.customerName || o.customerDetails?.name || 'Guest Diner',
      o.customerPhone || o.customerDetails?.phone || '',
      (o.status || 'pending').toUpperCase(),
      (o.paymentStatus || 'unpaid').toUpperCase(),
      (o.paymentMethod || 'UPI').toUpperCase(),
      (o.items || []).reduce((s, it) => s + (it.quantity || 1), 0),
      consolidateOrderItems(o.items || []).map(it => `${it.quantity || 1}x ${it.name || it.item?.name || 'Item'}`).join(', '),
      Number(o.subTotal || o.subtotal || o.total || 0),
      Number(o.taxAmount || 0),
      Math.round(Number(o.totalAmount || o.finalAmount || o.total || 0)),
      o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : ''
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = [
      { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 20 }, { wch: 16 },
      { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 35 },
      { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 22 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orders Master");

    const fileName = `serviq_orders_master_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    toast.success("Orders master ledger downloaded as Excel (.xlsx)!");
  };

  // Print Bill / KOT Handler
  const handlePrintReceipt = (order) => {
    printOrderBill(order);
  };

  // WhatsApp Bill Message Generator
  const getWhatsAppBillUrl = (order) => {
    return generateWhatsappBillUrl(order);
  };

  // Computed Metrics (Harmonized with DB across all pagination pages - ONLY PAID orders count towards sales)
  const metrics = useMemo(() => {
    if (serverSummary) {
      return serverSummary;
    }

    const isOrderPaid = (o) => {
      if (!o) return false;
      const ps = String(o.paymentStatus || '').toLowerCase().trim();
      if (ps === 'paid' || o.isPaid === true) return true;
      if (o.status === 'completed' && !['pending', 'unpaid', 'failed'].includes(ps)) return true;
      return false;
    };

    const totalOrders = totalServerOrders || localOrders.length;
    const paidOrders = localOrders.filter(isOrderPaid);
    const completedRate = totalOrders > 0 ? Math.round((paidOrders.length / totalOrders) * 100) : 0;

    const cancelledOrders = localOrders.filter(o => o.status === 'cancelled');
    const cancelledCount = cancelledOrders.length;
    const cancelledRate = totalOrders > 0 ? Math.round((cancelledCount / totalOrders) * 100) : 0;

    const activeOrders = localOrders.filter(o => o.status !== 'cancelled' && !isOrderPaid(o));
    const pendingCount = localOrders.filter(o => o.status === 'pending').length;

    const totalRevenue = paidOrders
      .reduce((sum, o) => {
        const itemsSum = (o.items || []).reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
        const discount = Number(o.discountAmount) || 0;
        const tax = Number(o.taxAmount) || 0;
        const raw = Number(o.settledAmount ?? o.totalAmount ?? o.total ?? o.finalAmount ?? 0);
        const orderAmt = (raw > 0 && Math.abs(raw - (itemsSum - discount + tax)) <= 1)
          ? raw
          : (itemsSum > 0 ? Math.max(0, itemsSum - discount + tax) : raw);
        return sum + orderAmt;
      }, 0);

    const aov = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;

    return {
      totalOrders,
      completedRate,
      activeOrdersCount: activeOrders.length,
      pendingCount,
      totalRevenue,
      aov,
      cancelledCount,
      cancelledRate
    };
  }, [serverSummary, localOrders, totalServerOrders]);

  // Filtered & Sorted Orders with Enterprise Dining Session Consolidation
  const filteredOrders = useMemo(() => {
    // 0. First, consolidate any child round orders (e.g. #GST-0134-1 into #GST-0134)
    const sessionMap = new Map();
    const consolidatedList = [];

    localOrders.forEach(o => {
      const rawNum = String(o.orderNumber || o._id || '').trim();
      const isChildSuffix = /^(.+)-(\d+)$/.test(rawNum);
      const parentNum = isChildSuffix ? rawNum.replace(/-(\d+)$/, '') : rawNum;
      const tblStr = String(o.tableNumber || o.table || '').trim().toLowerCase();
      // Group by table + parent order number (or session)
      const groupKey = tblStr && tblStr !== 'walk-in' && tblStr !== 'takeaway' && tblStr !== 'counter'
        ? `${tblStr}_${parentNum}`
        : `${o._id || rawNum}`;

      if (isChildSuffix && sessionMap.has(groupKey)) {
        const parent = sessionMap.get(groupKey);
        const childTotal = Number(o.totalAmount || o.finalAmount || o.total || 0);
        parent.total = (Number(parent.totalAmount || parent.finalAmount || parent.total || 0) + childTotal);
        parent.totalAmount = parent.total;
        parent.finalAmount = parent.total;
        parent.subTotal = (Number(parent.subTotal || 0) + (Number(o.subTotal) || childTotal));
        parent.items = consolidateOrderItems([...(parent.items || []), ...(o.items || [])]);
        if (o.status === 'completed' || parent.status === 'completed') parent.status = 'completed';
        if (o.paymentStatus === 'paid' || parent.paymentStatus === 'paid') parent.paymentStatus = 'paid';
      } else {
        const clone = { ...o, items: consolidateOrderItems(o.items || []) };
        sessionMap.set(groupKey, clone);
        consolidatedList.push(clone);
      }
    });

    return consolidatedList
      .filter(o => {
        const status = (o.status || 'pending').toLowerCase();
        const payStatus = (o.paymentStatus || 'unpaid').toLowerCase();
        const payMethod = (o.paymentMethod || '').toLowerCase();

        // 1. Search Query (Order #, Name, Phone, Table)
        if (search && search.trim()) {
          const q = search.trim().toLowerCase();
          const orderNum = String(o.orderNumber || o._id || '').toLowerCase();
          const name = String(o.customerName || o.customerDetails?.name || '').toLowerCase();
          const phone = String(o.customerPhone || o.customerDetails?.phone || '');
          const rawTbl = String(o.tableNumber || o.table || '').toLowerCase();
          const cleanTbl = rawTbl.replace(/^(?:table\s*(?:no\.?|#|-)?\s*|t-?\s*)/i, '').trim();

          const tablePrefixMatch = q.match(/^(?:table\s*(?:no\.?|#|-)?\s*|t-?\s*)(\w+)/i);
          const cleanQueryTable = tablePrefixMatch ? tablePrefixMatch[1].toLowerCase().trim() : (q.replace(/\D/g, '').trim() || q);

          const tableMatches = rawTbl.includes(q) ||
            cleanTbl === cleanQueryTable ||
            cleanTbl.includes(cleanQueryTable) ||
            rawTbl.includes(cleanQueryTable) ||
            (cleanQueryTable && `table ${cleanTbl}` === q);

          const matches = orderNum.includes(q) || name.includes(q) || phone.includes(q) || tableMatches;
          if (!matches) return false;
        }

        // 2. Payment Filter
        if (paymentFilter === 'paid' && payStatus !== 'paid') return false;
        if (paymentFilter === 'unpaid' && payStatus === 'paid') return false;
        if (paymentFilter === 'upi' && !(payMethod.includes('upi') || payMethod.includes('gpay') || payMethod.includes('phonepe') || payMethod.includes('paytm') || payMethod.includes('qr') || payMethod.includes('online'))) return false;
        if (paymentFilter === 'cash' && !(payMethod.includes('cash') || !payMethod)) return false;
        if (paymentFilter === 'card' && !(payMethod.includes('card') || payMethod.includes('debit') || payMethod.includes('credit'))) return false;
        if (paymentFilter === 'khata' && !(payMethod.includes('khata') || payMethod.includes('borrow') || payMethod.includes('ledger') || payStatus === 'khata')) return false;

        // 3. Status Filter
        if (statusFilter !== 'all' && status !== statusFilter) return false;

        // 4. Date Filter
        if (dateFilter && dateFilter !== 'all') {
          const oDate = new Date(o.createdAt || Date.now());
          const now = new Date();
          if (dateFilter === 'today') {
            if (oDate.toDateString() !== now.toDateString()) return false;
          } else if (dateFilter === 'yesterday') {
            const yest = new Date(now);
            yest.setDate(yest.getDate() - 1);
            if (oDate.toDateString() !== yest.toDateString()) return false;
          } else if (dateFilter === 'this_week') {
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1);
            const startOfWeek = new Date(now);
            startOfWeek.setDate(diff);
            startOfWeek.setHours(0, 0, 0, 0);
            if (oDate < startOfWeek) return false;
          } else if (dateFilter === 'last_7_days') {
            const past7 = new Date(now);
            past7.setDate(past7.getDate() - 6);
            past7.setHours(0, 0, 0, 0);
            if (oDate < past7) return false;
          } else if (dateFilter === 'this_month') {
            if (oDate.getMonth() !== now.getMonth() || oDate.getFullYear() !== now.getFullYear()) return false;
          } else if (dateFilter === 'custom') {
            if (startDate) {
              const s = new Date(startDate);
              s.setHours(0, 0, 0, 0);
              if (oDate < s) return false;
            }
            if (endDate) {
              const e = new Date(endDate);
              e.setHours(23, 59, 59, 999);
              if (oDate > e) return false;
            }
          }
        }

        return true;
      })
      .sort((a, b) => {
        const aTotal = Number(a.totalAmount || a.finalAmount || a.total || 0);
        const bTotal = Number(b.totalAmount || b.finalAmount || b.total || 0);
        const aDate = new Date(a.createdAt || 0).getTime();
        const bDate = new Date(b.createdAt || 0).getTime();

        if (sortBy === 'newest') return bDate - aDate;
        if (sortBy === 'oldest') return aDate - bDate;
        if (sortBy === 'highest_amount') return bTotal - aTotal;
        if (sortBy === 'lowest_amount') return aTotal - bTotal;
        return 0;
      });
  }, [localOrders, search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate]);

  // Group Filtered Orders by Date
  const groupedOrdersByDate = useMemo(() => {
    const groups = [];
    const groupMap = new Map();

    filteredOrders.forEach(ord => {
      const d = ord.createdAt ? new Date(ord.createdAt) : new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = d.toDateString() === yesterday.toDateString();

      let formattedLabel = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      if (isToday) {
        formattedLabel = `Today • ${formattedLabel}`;
      } else if (isYesterday) {
        formattedLabel = `Yesterday • ${formattedLabel}`;
      }

      if (!groupMap.has(dateKey)) {
        const newGroup = {
          dateKey,
          label: formattedLabel,
          orders: [],
          totalRevenue: 0
        };
        groupMap.set(dateKey, newGroup);
        groups.push(newGroup);
      }

      const grp = groupMap.get(dateKey);
      grp.orders.push(ord);
      grp.totalRevenue += Number(ord.totalAmount || ord.finalAmount || ord.total || 0);
    });

    return groups;
  }, [filteredOrders]);

  // Reset page when filter changes
  useEffect(() => {
    setOrdersPage(1);
  }, [search, paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate]);

  const totalOrdersPages = isServerPaginated
    ? totalServerPages
    : Math.max(1, Math.ceil(filteredOrders.length / ordersPageSize));

  const totalCount = isServerPaginated ? totalServerOrders : filteredOrders.length;
  const startCount = totalCount > 0 ? ((ordersPage - 1) * ordersPageSize) + 1 : 0;
  const endCount = isServerPaginated
    ? Math.min(ordersPage * ordersPageSize, totalServerOrders)
    : Math.min(ordersPage * ordersPageSize, filteredOrders.length);

  const paginatedOrders = useMemo(() => {
    if (isServerPaginated) return localOrders;
    const start = (ordersPage - 1) * ordersPageSize;
    return filteredOrders.slice(start, start + ordersPageSize);
  }, [isServerPaginated, localOrders, filteredOrders, ordersPage, ordersPageSize]);

  // Group paginated orders by dateKey for date-wise table display
  const paginatedGroupedOrders = useMemo(() => {
    const groups = [];
    const groupMap = new Map();

    paginatedOrders.forEach(ord => {
      const d = ord.createdAt ? new Date(ord.createdAt) : new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = d.toDateString() === yesterday.toDateString();

      let formattedLabel = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      if (isToday) {
        formattedLabel = `${formattedLabel} (Today)`;
      } else if (isYesterday) {
        formattedLabel = `${formattedLabel} (Yesterday)`;
      }

      if (!groupMap.has(dateKey)) {
        const newGroup = {
          dateKey,
          label: formattedLabel,
          orders: [],
          totalRevenue: 0
        };
        groupMap.set(dateKey, newGroup);
        groups.push(newGroup);
      }

      const grp = groupMap.get(dateKey);
      grp.orders.push(ord);

      const itemsSum = (ord.items || []).reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
      const ordTax = Number(ord.taxAmount) || 0;
      const ordDiscount = Number(ord.discountAmount) || 0;
      const rawTotal = Number(ord.totalAmount ?? ord.total ?? ord.finalAmount ?? 0);
      const total = (rawTotal > 0 && Math.abs(rawTotal - (itemsSum - ordDiscount + ordTax)) <= 1)
        ? rawTotal
        : (itemsSum > 0 ? Math.max(0, itemsSum - ordDiscount + ordTax) : rawTotal);

      if (ord.status !== 'cancelled') {
        grp.totalRevenue += total;
      }
    });

    return groups;
  }, [paginatedOrders]);

  const activeFilterCount = (search.trim() ? 1 : 0) +
    (paymentFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0) +
    (dateFilter !== 'all' ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  const handleOpenFilterModal = () => {
    setDraftSearch(search);
    setDraftPaymentFilter(paymentFilter);
    setDraftStatusFilter(statusFilter);
    setDraftSortBy(sortBy);
    setDraftDateFilter(dateFilter);
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    setIsFilterModalOpen(true);
  };

  const handleApplyFilters = () => {
    setSearch(draftSearch);
    setPaymentFilter(draftPaymentFilter);
    setStatusFilter(draftStatusFilter);
    setSortBy(draftSortBy);
    setDateFilter(draftDateFilter);
    setStartDate(draftStartDate);
    setEndDate(draftEndDate);
    setOrdersPage(1);
    fetchOrders(1, draftSearch, draftPaymentFilter, draftStatusFilter, draftSortBy, draftDateFilter, draftStartDate, draftEndDate);
    setIsFilterModalOpen(false);
  };

  const resetFilters = () => {
    setDraftSearch('');
    setDraftPaymentFilter('all');
    setDraftStatusFilter('all');
    setDraftSortBy('newest');
    setDraftDateFilter('all');
    setDraftStartDate('');
    setDraftEndDate('');
    setSearch('');
    setPaymentFilter('all');
    setStatusFilter('all');
    setSortBy('newest');
    setDateFilter('all');
    setStartDate('');
    setEndDate('');
    setOrdersPage(1);
    fetchOrders(1, '', 'all', 'all', 'newest', 'all', '', '');
    setIsFilterModalOpen(false);
  };

  const handleRemoveSearch = () => {
    setSearch('');
    setDraftSearch('');
    setOrdersPage(1);
    fetchOrders(1, '', paymentFilter, statusFilter, sortBy, dateFilter, startDate, endDate);
  };

  const handleRemovePayment = () => {
    setPaymentFilter('all');
    setDraftPaymentFilter('all');
    setOrdersPage(1);
    fetchOrders(1, search, 'all', statusFilter, sortBy, dateFilter, startDate, endDate);
  };

  const handleRemoveStatus = () => {
    setStatusFilter('all');
    setDraftStatusFilter('all');
    setOrdersPage(1);
    fetchOrders(1, search, paymentFilter, 'all', sortBy, dateFilter, startDate, endDate);
  };

  const handleRemoveSort = () => {
    setSortBy('newest');
    setDraftSortBy('newest');
    setOrdersPage(1);
    fetchOrders(1, search, paymentFilter, statusFilter, 'newest', dateFilter, startDate, endDate);
  };

  const handleRemoveDate = () => {
    setDateFilter('all');
    setStartDate('');
    setEndDate('');
    setDraftDateFilter('all');
    setDraftStartDate('');
    setDraftEndDate('');
    setOrdersPage(1);
    fetchOrders(1, search, paymentFilter, statusFilter, sortBy, 'all', '', '');
  };

  // Ellipsis Pagination Generator Helper
  const getPaginationRange = (current, total) => {
    if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, '...', total];
    if (current >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  return (
    <div className={styles.page}>
      <Toaster position="top-center" containerStyle={{ zIndex: 99999999 }} toastOptions={{ style: { zIndex: 99999999, fontWeight: '700' } }} />

      {/* ── Top Header Row ── */}
      <div className={styles.headerRow}>
        <div className={styles.titleArea}>
          <div className={styles.brandIconWrap} style={{ background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)', color: '#4f46e5', borderColor: 'rgba(79, 70, 229, 0.3)' }}>
            <ShoppingBag size={18} />
          </div>
          <h2 className={styles.title}>Orders Directory & Management</h2>
        </div>

        <div className={styles.headerActions}>
          {/* Header Instant Search Bar */}
          <div className={styles.searchField} style={{ position: 'relative', minWidth: '180px', maxWidth: '280px' }}>
            <Search size={14} className={styles.searchIcon} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search table, order, phone..."
              value={search}
              onChange={(e) => {
                const val = e.target.value;
                setSearch(val);
                setDraftSearch(val);
                setOrdersPage(1);
              }}
              className={styles.modalSearchInput}
              style={{
                paddingLeft: '2.1rem',
                paddingRight: '1.8rem',
                height: '34px',
                fontSize: '0.8rem',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                background: '#ffffff',
                width: '100%',
                outline: 'none'
              }}
            />
            {search && (
              <button
                type="button"
                onClick={handleRemoveSearch}
                className={styles.clearBtn}
                title="Clear search"
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Quick Date-Wise Filter Select */}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: dateFilter !== 'all' ? '#eff6ff' : '#ffffff',
              border: dateFilter !== 'all' ? '1.5px solid #3b82f6' : '1.5px solid #cbd5e1',
              borderRadius: '8px',
              padding: '0 8px',
              height: '34px',
              transition: 'all 0.15s ease'
            }}>
              <Calendar size={13} color={dateFilter !== 'all' ? '#2563eb' : '#64748b'} />
              <select
                value={dateFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setDateFilter(val);
                  setDraftDateFilter(val);
                  setOrdersPage(1);
                  if (val !== 'custom') {
                    setStartDate('');
                    setEndDate('');
                    setDraftStartDate('');
                    setDraftEndDate('');
                    fetchOrders(1, search, paymentFilter, statusFilter, sortBy, val, '', '');
                  } else {
                    handleOpenFilterModal();
                  }
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '0.8rem',
                  color: dateFilter !== 'all' ? '#1e40af' : '#334155',
                  fontWeight: dateFilter !== 'all' ? 700 : 500,
                  outline: 'none',
                  cursor: 'pointer'
                }}
                title="Date Filter"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="this_week">This Week</option>
                <option value="last_7_days">Last 7 Days</option>
                <option value="this_month">This Month</option>
                <option value="custom">Custom Date...</option>
              </select>
            </div>
          </div>

          {/* Combined Filter Button */}
          <button
            className={`${styles.btnSecondary} ${hasActiveFilters ? styles.btnFilterActive : ''}`}
            onClick={handleOpenFilterModal}
            title="Filter and Search Orders"
          >
            <Filter size={13} color={hasActiveFilters ? "#2563eb" : "#475569"} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className={styles.filterBadgeCount}>{activeFilterCount}</span>
            )}
          </button>

          <button
            className={styles.btnSecondary}
            onClick={handleExportExcel}
            title="Download Excel (.xlsx) Master Ledger"
          >
            <FileSpreadsheet size={13} color="#16a34a" />
            <span>Download Excel</span>
          </button>

          <button
            className={styles.btnSecondary}
            onClick={() => fetchOrders(ordersPage, search, paymentFilter, statusFilter, sortBy)}
            title="Refresh Orders"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          </button>

          {onNavigateTab && (
            <button
              className={styles.btnPrimary}
              onClick={() => onNavigateTab('pos')}
              style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)' }}
            >
              <Plus size={13} />

            </button>
          )}
        </div>
      </div>

      {/* ── Top 4 KPI Ribbon Cards ── */}
      <div className={styles.compactKpiRibbon}>
        {/* 1. Total Orders */}
        <div className={styles.miniKpiCard}>
          <div className={styles.miniKpiInfo}>
            <span className={styles.miniKpiLabel}>Total Orders</span>
            <div className={styles.miniKpiValueRow}>
              <span className={styles.miniKpiVal}>{metrics.totalOrders}</span>
              <span className={styles.miniKpiSub}>({metrics.completedRate}% Completed)</span>
            </div>
          </div>
          <div className={`${styles.miniKpiIcon} ${styles.iconEmerald}`}>
            <ShoppingBag size={16} />
          </div>
        </div>

        {/* 2. Live Active Queue */}
        <div className={styles.miniKpiCard}>
          <div className={styles.miniKpiInfo}>
            <span className={styles.miniKpiLabel}>Active Queue</span>
            <div className={styles.miniKpiValueRow}>
              <span className={styles.miniKpiVal}>{metrics.activeOrdersCount}</span>
              <span className={styles.miniKpiSub} style={{ color: '#d97706' }}>
                ({metrics.pendingCount} Pending)
              </span>
            </div>
          </div>
          <div className={`${styles.miniKpiIcon} ${styles.iconAmber}`}>
            <Flame size={16} />
          </div>
        </div>

        {/* 3. Total Revenue */}
        <div className={styles.miniKpiCard}>
          <div className={styles.miniKpiInfo}>
            <span className={styles.miniKpiLabel}>Total Sales</span>
            <div className={styles.miniKpiValueRow}>
              <span className={styles.miniKpiVal}>{formatCurrency(metrics.totalRevenue)}</span>
            </div>
          </div>
          <div className={`${styles.miniKpiIcon} ${styles.iconIndigo}`}>
            <IndianRupee size={16} />
          </div>
        </div>

        {/* 4. Average Order Value (AOV) */}
        <div className={styles.miniKpiCard}>
          <div className={styles.miniKpiInfo}>
            <span className={styles.miniKpiLabel}>Average Order Value (AOV)</span>
            <div className={styles.miniKpiValueRow}>
              <span className={styles.miniKpiVal}>{formatCurrency(metrics.aov)}</span>
            </div>
          </div>
          <div className={`${styles.miniKpiIcon} ${styles.iconRose}`}>
            <Receipt size={16} />
          </div>
        </div>

        {/* 5. Cancelled Orders Section (Non-clickable stat card, consistent with other KPI cards) */}
        <div className={styles.miniKpiCard}>
          <div className={styles.miniKpiInfo}>
            <span className={styles.miniKpiLabel} style={{ color: '#dc2626' }}>Cancelled Orders</span>
            <div className={styles.miniKpiValueRow}>
              <span className={styles.miniKpiVal} style={{ color: '#dc2626' }}>{metrics.cancelledCount}</span>
              <span className={styles.miniKpiSub} style={{ color: '#ef4444' }}>
                ({metrics.cancelledRate}% Rate)
              </span>
            </div>
          </div>
          <div className={`${styles.miniKpiIcon} ${styles.iconRose}`}>
            <XCircle size={16} />
          </div>
        </div>
      </div>

      {/* ── Full-Width Maximized Table Card ── */}
      <div className={styles.fullWidthCard}>
        {/* Active Filter Pills Bar (Only shown if filters are active) */}
        {hasActiveFilters && (
          <div className={styles.activeFilterPillsBar}>
            <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>Active Filters:</span>
            {search && (
              <span className={styles.filterChip}>
                Search: "{search}"
                <button type="button" onClick={handleRemoveSearch} className={styles.filterChipRemove}>
                  <X size={10} />
                </button>
              </span>
            )}
            {paymentFilter !== 'all' && (
              <span className={styles.filterChip}>
                Payment: {paymentFilter.toUpperCase()}
                <button type="button" onClick={handleRemovePayment} className={styles.filterChipRemove}>
                  <X size={10} />
                </button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className={styles.filterChip}>
                Status: {statusFilter.toUpperCase()}
                <button type="button" onClick={handleRemoveStatus} className={styles.filterChipRemove}>
                  <X size={10} />
                </button>
              </span>
            )}
            {dateFilter !== 'all' && (
              <span className={styles.filterChip}>
                Date: {
                  dateFilter === 'custom' && (startDate || endDate)
                    ? `${startDate || 'Start'} to ${endDate || 'Now'}`
                    : dateFilter.replace('_', ' ').toUpperCase()
                }
                <button type="button" onClick={handleRemoveDate} className={styles.filterChipRemove}>
                  <X size={10} />
                </button>
              </span>
            )}
            {sortBy !== 'newest' && (
              <span className={styles.filterChip}>
                Sort: {sortBy.replace('_', ' ').toUpperCase()}
                <button type="button" onClick={handleRemoveSort} className={styles.filterChipRemove}>
                  <X size={10} />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={resetFilters}
              style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer', marginLeft: 'auto' }}
            >
              Clear All
            </button>
          </div>
        )}

        {/* Dense Data Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>Order id</th>
                <th className={styles.th}>Table No</th>
                <th className={styles.th}>Customer</th>
                <th className={styles.th}>Phone Number</th>
                <th className={styles.th}>Payment</th>
                <th className={styles.th}>Date & Time</th>
                <th className={styles.th}>Total Amount</th>
                <th className={styles.th} style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, sIdx) => (
                  <tr key={sIdx} className={styles.skeletonRow}>
                    {/* Order ID + Channel Badge */}
                    <td className={styles.skeletonCell}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div className={styles.skeletonLine} style={{ width: '55px', height: '14px', borderRadius: '5px' }} />
                        <div className={styles.skeletonPill} style={{ width: '50px', height: '16px', borderRadius: '4px' }} />
                      </div>
                    </td>
                    {/* Table / Area */}
                    <td className={styles.skeletonCell}>
                      <div className={styles.skeletonLine} style={{ width: '65px', height: '13px' }} />
                    </td>
                    {/* Customer Name + Phone */}
                    <td className={styles.skeletonCell}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div className={styles.skeletonLine} style={{ width: sIdx % 2 === 0 ? '105px' : '85px', height: '13px' }} />
                        <div className={styles.skeletonLine} style={{ width: '65px', height: '10px', opacity: 0.65 }} />
                      </div>
                    </td>
                    {/* Items: Count + Preview */}
                    <td className={styles.skeletonCell}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div className={styles.skeletonLine} style={{ width: '45px', height: '14px', borderRadius: '4px' }} />
                        <div className={styles.skeletonLine} style={{ width: '120px', height: '10px', opacity: 0.65 }} />
                      </div>
                    </td>
                    {/* Status Pill */}
                    <td className={styles.skeletonCell}>
                      <div className={styles.skeletonPill} style={{ width: '70px', height: '22px' }} />
                    </td>
                    {/* Date & Time */}
                    <td className={styles.skeletonCell}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div className={styles.skeletonLine} style={{ width: '65px', height: '12px' }} />
                        <div className={styles.skeletonLine} style={{ width: '55px', height: '10px', opacity: 0.65 }} />
                      </div>
                    </td>
                    {/* Total Amount */}
                    <td className={styles.skeletonCell}>
                      <div className={styles.skeletonLine} style={{ width: '60px', height: '14px' }} />
                    </td>
                    {/* Action: View Button */}
                    <td className={styles.skeletonCell} style={{ textAlign: 'center' }}>
                      <div className={styles.skeletonLine} style={{ width: '78px', height: '24px', margin: '0 auto', borderRadius: '7px' }} />
                    </td>
                  </tr>
                ))
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className={styles.emptyState}>
                      <ShoppingBag size={34} strokeWidth={1.5} />
                      <p style={{ margin: 0, fontWeight: 500, color: '#64748b' }}>
                        No orders match your selected filter criteria.
                      </p>
                      {hasActiveFilters && (
                        <button className={styles.resetBtn} onClick={resetFilters}>
                          Clear All Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedGroupedOrders.map((group, groupIdx) => {
                  return (
                    <React.Fragment key={group.dateKey}>
                      {/* Date Group Header Row (Item Summary Style) */}
                      <tr
                        style={{
                          background: '#f8fafc',
                          borderTop: '1px solid #e2e8f0',
                          borderBottom: '1px solid #e2e8f0'
                        }}
                      >
                        <td colSpan={8} style={{ padding: '8px 16px', color: '#0f172a', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <Calendar size={14} color="#2563eb" />
                              <span style={{ fontWeight: 500, color: '#0f172a' }}>{group.label}</span>
                              <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#64748b', marginLeft: '4px' }}>
                                ({group.orders.length} {group.orders.length === 1 ? 'Order' : 'Orders'})
                              </span>
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', fontSize: '0.75rem' }}>
                              <span style={{ color: '#2563eb', fontWeight: 500 }}>
                                {group.orders.length} {group.orders.length === 1 ? 'Order' : 'Orders'}
                              </span>
                              <span style={{ color: '#0f172a', fontWeight: 500 }}>
                                {formatCurrency(Math.round(group.totalRevenue))}
                              </span>
                            </span>
                          </div>
                        </td>
                      </tr>

                      {group.orders.map((ord, idx) => {
                        const custName = ord.customerName || ord.customerDetails?.name || 'Guest Diner';
                        const custPhone = ord.customerPhone || ord.customerDetails?.phone;
                        const hasPhone = custPhone && custPhone !== '';
                        const orderNum = ord.orderNumber || ord._id?.slice(-5) || 'ORD';
                        const itemsCalculatedSum = (ord.items || []).reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
                        const ordTax = Number(ord.taxAmount) || 0;
                        const ordDiscount = Number(ord.discountAmount) || 0;
                        const rawTotal = Number(ord.totalAmount ?? ord.total ?? ord.finalAmount ?? 0);
                        const total = (rawTotal > 0 && Math.abs(rawTotal - (itemsCalculatedSum - ordDiscount + ordTax)) <= 1)
                          ? rawTotal
                          : (itemsCalculatedSum > 0 ? Math.max(0, itemsCalculatedSum - ordDiscount + ordTax) : rawTotal);
                        const itemsCount = ord.items?.reduce((s, it) => s + (Number(it.quantity) || 1), 0) || ord.items?.length || 1;
                        const firstItem = ord.items?.[0]?.name || ord.items?.[0]?.item?.name || 'Item';
                        const channel = (ord.orderType || ord.channel || 'dine-in').toLowerCase();
                        const status = (ord.status || 'pending').toLowerCase();
                        const payStatus = (ord.paymentStatus || 'unpaid').toLowerCase();
                        const isSelected = selectedOrder?._id === ord._id;

                        return (
                          <motion.tr
                            key={ord._id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.3) }}
                            className={`${styles.trHover} ${isSelected ? styles.trActive : ''}`}
                            style={status === 'cancelled' ? { backgroundColor: 'rgba(254, 242, 242, 0.45)', cursor: 'default' } : {}}
                            onClick={() => {
                              if (status === 'cancelled') return;
                              setSelectedOrder(ord);
                            }}
                          >
                            {/* Order # & Token in SINGLE LINE */}
                            <td className={styles.td}>
                              <div className={styles.orderIdSingleLine}>
                                <span className={styles.orderNumberText}>#{orderNum}</span>
                                {ord.tokenNumber && (
                                  <span className={styles.tokenBadge}>T#{ord.tokenNumber}</span>
                                )}
                              </div>
                            </td>

                            {/* Table No / Channel */}
                            <td className={styles.td}>
                              {channel.includes('dine') ? (
                                <span className={`${styles.channelPill} ${styles.channelDineIn}`}>
                                  Table {ord.tableNumber || ord.table || '1'}
                                </span>
                              ) : channel.includes('takeaway') ? (
                                <span className={`${styles.channelPill} ${styles.channelTakeaway}`}>
                                  Takeaway
                                </span>
                              ) : channel.includes('delivery') ? (
                                <span className={`${styles.channelPill} ${styles.channelDelivery}`}>
                                  Delivery
                                </span>
                              ) : (
                                <span className={`${styles.channelPill} ${styles.channelQr}`}>
                                  QR Order
                                </span>
                              )}
                            </td>

                            {/* Customer Name */}
                            <td className={styles.td}>
                              <span className={styles.nameRow} style={{ fontWeight: 450, color: '#0f172a' }}>{custName}</span>
                            </td>

                            {/* Customer Phone */}
                            <td className={styles.td}>
                              {custPhone && custPhone !== 'Not Provided' ? (
                                <span style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 450, fontFamily: 'monospace' }}>
                                  {custPhone}
                                </span>
                              ) : (
                                <span style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>—</span>
                              )}
                            </td>

                            {/* Payment & Status */}
                            <td className={styles.td}>
                              {status === 'cancelled' ? (
                                <span className={styles.paymentCancelled}>
                                  <XCircle size={11} />
                                  <span>Cancelled</span>
                                </span>
                              ) : (payStatus === 'paid' || ord.isPaid) ? (() => {
                                const rawM = String(ord.paymentMethod || ord.items?.find(it => it.itemPaymentMethod)?.itemPaymentMethod || '').toLowerCase();
                                let badgeClass = styles.paymentPaidUpi;
                                let label = 'UPI';

                                if (rawM.includes('upi') || rawM.includes('gpay') || rawM.includes('qr') || rawM.includes('phonepe') || rawM.includes('paytm') || rawM.includes('online')) {
                                  badgeClass = styles.paymentPaidUpi;
                                  label = 'UPI';
                                } else if (rawM.includes('card') || rawM.includes('debit') || rawM.includes('credit')) {
                                  badgeClass = styles.paymentPaidCard;
                                  label = 'Card';
                                } else if (rawM.includes('khata') || rawM.includes('borrow') || rawM.includes('ledger')) {
                                  badgeClass = styles.paymentPaidKhata;
                                  label = 'Khata';
                                } else {
                                  badgeClass = styles.paymentPaidCash;
                                  label = 'Cash';
                                }

                                return (
                                  <span className={badgeClass}>
                                    <CheckCircle2 size={11} />
                                    <span>Paid • {label}</span>
                                  </span>
                                );
                              })() : payStatus === 'khata' ? (
                                <span className={styles.paymentPaidKhata}>
                                  <BookOpen size={11} />
                                  <span>Khata • Pending</span>
                                </span>
                              ) : payStatus === 'partial' ? (
                                <span className={styles.paymentPaidCash}>
                                  <Clock size={11} />
                                  <span>Partial • ₹{ord.paidAmount || 0}</span>
                                </span>
                              ) : (
                                <span className={styles.paymentUnpaid}>
                                  <Clock size={11} />
                                  <span>Unpaid</span>
                                </span>
                              )}
                            </td>

                            {/* Date & Time */}
                            <td className={styles.td} style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '450' }}>
                              {formatDateTime(ord.createdAt)}
                            </td>

                            {/* Total Amount */}
                            <td className={styles.td}>
                              <span
                                className={styles.amountText}
                                style={{
                                  color: status === 'cancelled' ? '#dc2626' : ((status === 'completed' || status === 'served') ? '#059669' : '#0f172a'),
                                  textDecoration: status === 'cancelled' ? 'line-through' : 'none',
                                  fontWeight: 450
                                }}
                              >
                                {formatCurrency(total)}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className={styles.td} style={{ textAlign: 'center' }}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedOrder(ord);
                                }}
                                className={styles.actionBtn}
                              >
                                <Eye size={12} />
                                <span>View Bill</span>
                              </button>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pinned Bottom Table Footer with Pagination */}
        <div className={styles.tableFooter}>
          {isLoading ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <RefreshCw size={12} className="animate-spin" color="#0f172a" />
              <span>Loading orders directory...</span>
            </span>
          ) : (
            <span style={{ fontSize: '12px', fontWeight: 400, color: '#64748b' }}>
              Showing <span style={{ fontWeight: 600, color: '#0f172a' }}>{startCount} - {endCount}</span> of <span style={{ fontWeight: 600, color: '#0f172a' }}>{totalCount}</span> orders
            </span>
          )}

          {totalOrdersPages > 1 && (
            <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
              <button
                type="button"
                disabled={ordersPage === 1}
                onClick={() => setOrdersPage(p => Math.max(1, p - 1))}
                style={{ padding: '3px 10px', height: '26px', borderRadius: '6px', border: '1px solid #e2e8f0', background: ordersPage === 1 ? '#f8fafc' : '#ffffff', color: ordersPage === 1 ? '#cbd5e1' : '#334155', fontWeight: 500, fontSize: '11.5px', cursor: ordersPage === 1 ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease' }}
              >
                Prev
              </button>
              {getPaginationRange(ordersPage, totalOrdersPages).map((p, idx) => (
                p === '...' ? (
                  <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: '#94a3b8', fontSize: '11px' }}>...</span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setOrdersPage(p)}
                    style={{ minWidth: '26px', height: '26px', padding: '0 4px', borderRadius: '6px', border: 'none', background: ordersPage === p ? '#0f172a' : '#f8fafc', color: ordersPage === p ? '#ffffff' : '#475569', fontWeight: 500, fontSize: '11.5px', cursor: 'pointer', transition: 'all 0.15s ease' }}
                  >
                    {p}
                  </button>
                )
              ))}
              <button
                type="button"
                disabled={ordersPage === totalOrdersPages}
                onClick={() => setOrdersPage(p => Math.min(totalOrdersPages, p + 1))}
                style={{ padding: '3px 10px', height: '26px', borderRadius: '6px', border: '1px solid #e2e8f0', background: ordersPage === totalOrdersPages ? '#f8fafc' : '#ffffff', color: ordersPage === totalOrdersPages ? '#cbd5e1' : '#334155', fontWeight: 500, fontSize: '11.5px', cursor: ordersPage === totalOrdersPages ? 'not-allowed' : 'pointer', transition: 'all 0.15s ease' }}
              >
                Next
              </button>
            </div>
          )}

          <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>Click row to open 360° Order Details</span>
        </div>
      </div>

      {/* ── Right Slide-Over Side Drawer: Order 360° Details & Itemized Bill Receipt ── */}
      <AnimatePresence>
        {selectedOrder && (
          <div
            className={styles.drawerOverlay}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedOrder(null);
            }}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className={styles.drawerPanel}
              style={{ height: '100vh', maxHeight: '100vh', display: 'flex', flexDirection: 'column' }}
            >
              {/* Drawer Header */}
              <div className={styles.drawerHeader}>
                <div className={styles.drawerOrderTitleWrap}>
                  <div className={styles.brandIconWrap} style={{ width: '34px', height: '34px', background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)', color: '#4f46e5', borderColor: '#a5b4fc' }}>
                    <Receipt size={17} />
                  </div>
                  <div>
                    <h3 className={styles.drawerOrderId}>
                      Order #{selectedOrder.orderNumber || selectedOrder._id?.slice(-5)}
                    </h3>
                    <span className={styles.drawerTimestamp}>
                      {formatDateTime(selectedOrder.createdAt)}
                    </span>
                  </div>
                </div>

                <button onClick={() => setSelectedOrder(null)} className={styles.closeBtn}>
                  <X size={16} />
                </button>
              </div>

              {/* Drawer Body */}
              <div className={styles.drawerBody}>
                {/* 1. Customer Snapshot */}
                <div className={styles.customerSnapshotCard}>
                  <div className={styles.customerSnapshotLeft}>
                    <div className={styles.identityText}>
                      <span className={styles.nameRow} style={{ fontSize: '0.92rem' }}>
                        {selectedOrder.customerName || selectedOrder.customerDetails?.name || 'Guest Diner'}
                      </span>
                      {selectedOrder.customerPhone && selectedOrder.customerPhone !== 'Not Provided' && (
                        <span className={styles.phoneText} style={{ fontSize: '0.8rem', color: '#475569' }}>
                          📞 {selectedOrder.customerPhone}
                        </span>
                      )}
                    </div>
                  </div>

                  {(selectedOrder.customerPhone || selectedOrder.customerDetails?.phone) && (
                    <div className={styles.quickActionBtns}>
                      <a
                        href={`https://wa.me/91${String(selectedOrder.customerPhone || selectedOrder.customerDetails?.phone).replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.contactIconBtn}
                        title="WhatsApp Customer"
                      >
                        <MessageSquare size={13} color="#16a34a" />
                      </a>
                      <a
                        href={`tel:${selectedOrder.customerPhone || selectedOrder.customerDetails?.phone}`}
                        className={styles.contactIconBtn}
                        title="Call Customer"
                      >
                        <Phone size={13} />
                      </a>
                    </div>
                  )}
                </div>

                {/* 3. Special Instructions Alert */}
                {selectedOrder.specialInstructions && (
                  <div className={styles.specialNoteAlert}>
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                    <div>
                      <strong>Kitchen Note:</strong> {selectedOrder.specialInstructions}
                    </div>
                  </div>
                )}

                {/* 4. Itemized Bill Receipt Table */}
                <div className={styles.receiptCard}>
                  <div className={styles.receiptHeader}>
                    <h5 className={styles.receiptHeaderTitle}>
                      <Utensils size={13} color="#4f46e5" />
                      <span>Itemized Bill Receipt</span>
                    </h5>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>
                      {consolidateOrderItems(selectedOrder.items || []).length} items
                    </span>
                  </div>

                  <table className={styles.receiptTable}>
                    <thead>
                      <tr>
                        <th className={styles.receiptTh}>Item Details</th>
                        <th className={styles.receiptTh} style={{ textAlign: 'center' }}>Qty</th>
                        <th className={styles.receiptTh} style={{ textAlign: 'right' }}>Price</th>
                        <th className={styles.receiptTh} style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {consolidateOrderItems(selectedOrder.items || []).map((it, idx) => {
                        const itName = it.name || it.item?.name || 'Dish Item';
                        const itQty = Number(it.quantity) || 1;
                        const itPrice = Number(it.price || it.item?.price || 0);
                        const itTotal = itPrice * itQty;
                        const modifier = it.modifier || (it.variant?.name ? `Size: ${it.variant.name}` : (it.addons && it.addons.length > 0 ? it.addons.map(a => a.name).join(', ') : ''));

                        return (
                          <tr key={idx} className={styles.receiptTr}>
                            <td className={styles.receiptTd}>
                              <div className={styles.receiptItemName}>{itName}</div>
                              {modifier && <div className={styles.receiptItemModifier}>{modifier}</div>}
                              {(it.specialNotes || it.notes) && (
                                <div style={{ fontSize: '0.72rem', color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '2px', fontWeight: 700 }}>
                                  📝 Note: {it.specialNotes || it.notes}
                                </div>
                              )}
                            </td>
                            <td className={styles.receiptTd} style={{ textAlign: 'center', fontWeight: '800' }}>
                              x{itQty}
                            </td>
                            <td className={styles.receiptTd} style={{ textAlign: 'right' }}>
                              {formatCurrency(itPrice)}
                            </td>
                            <td className={styles.receiptTd} style={{ textAlign: 'right', fontWeight: '800', color: '#0f172a' }}>
                              {formatCurrency(itTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {(selectedOrder.notes || selectedOrder.specialInstructions || selectedOrder.customerDetails?.notes) && (
                    <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fef3c7', color: '#92400e', fontSize: '0.78rem', fontWeight: 600 }}>
                      📌 <strong>Chef Instruction:</strong> {selectedOrder.notes || selectedOrder.specialInstructions || selectedOrder.customerDetails?.notes}
                    </div>
                  )}

                  {/* Financial Bill Ledger Breakdown */}
                  <div style={{
                    background: '#f8fafc',
                    borderTop: '1px solid #e2e8f0',
                    padding: '1rem 1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem'
                  }}>
                    <div className={styles.calcRow}>
                      <span>Items Subtotal</span>
                      <span>{formatCurrency(selectedOrder.subTotal || selectedOrder.subtotal || selectedOrder.items?.reduce((s, i) => s + ((Number(i.price) || 0) * (Number(i.quantity) || 1)), 0) || selectedOrder.totalAmount || 0)}</span>
                    </div>
                    {selectedOrder.discountAmount > 0 && (
                      <div className={styles.calcRow} style={{ color: '#dc2626' }}>
                        <span>Discount Applied</span>
                        <span>- {formatCurrency(selectedOrder.discountAmount)}</span>
                      </div>
                    )}
                    {selectedOrder.taxAmount > 0 ? (
                      <div className={styles.calcRow}>
                        <span>Taxes & GST</span>
                        <span>+ {formatCurrency(selectedOrder.taxAmount)}</span>
                      </div>
                    ) : (
                      <div className={styles.calcRow} style={{ color: '#64748b', fontSize: '0.74rem' }}>
                        <span>Taxes & Levies</span>
                        <span>₹0 (Inclusive in menu price)</span>
                      </div>
                    )}
                    <div className={`${styles.calcRow} ${styles.calcRowHighlight}`} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '8px', marginTop: '6px' }}>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>Grand Total Payable</span>
                      <span style={{ color: '#4f46e5', fontWeight: 800, fontSize: '1.05rem' }}>
                        {(() => {
                          const drawerItemsSum = (selectedOrder.items || []).reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
                          const drawerTax = Number(selectedOrder.taxAmount) || 0;
                          const drawerDiscount = Number(selectedOrder.discountAmount) || 0;
                          const drawerRawTotal = Number(selectedOrder.totalAmount ?? selectedOrder.total ?? selectedOrder.finalAmount ?? 0);
                          const drawerFinal = (drawerRawTotal > 0 && Math.abs(drawerRawTotal - (drawerItemsSum - drawerDiscount + drawerTax)) <= 1)
                            ? drawerRawTotal
                            : (drawerItemsSum > 0 ? Math.max(0, drawerItemsSum - drawerDiscount + drawerTax) : drawerRawTotal);
                          return formatCurrency(drawerFinal);
                        })()}
                      </span>
                    </div>
                    <div className={styles.calcRow} style={{ marginTop: '4px', fontSize: '0.72rem' }}>
                      <span>Payment Status</span>
                      <span style={{ fontWeight: 700, color: (selectedOrder.paymentStatus || '').toLowerCase() === 'paid' ? '#059669' : '#dc2626' }}>
                        {(selectedOrder.paymentStatus || '').toLowerCase() === 'paid'
                          ? `PAID • ${(selectedOrder.paymentMethod || 'UPI').toUpperCase()}`
                          : 'UNPAID'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom spacer to prevent any content from ever being cut off */}
                <div style={{ height: '20px', flexShrink: 0 }} />
              </div>

              {/* Drawer Footer Actions */}
              <div className={styles.drawerFooter}>
                <button
                  type="button"
                  onClick={() => handlePrintReceipt(selectedOrder)}
                  className={styles.printReceiptBtn}
                  style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)', color: '#ffffff' }}
                >
                  <Printer size={15} />
                  <span>Print KOT / Bill</span>
                </button>

                <button
                  type="button"
                  onClick={() => openWhatsappBill(selectedOrder, { _id: tenantId })}
                  className={styles.whatsappBillBtn}
                  style={{
                    cursor: 'pointer',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                  title="Send WhatsApp E-Bill"
                >
                  <Send size={14} />
                  <span>WhatsApp Bill</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Filter & Search Modal Popup ── */}
      <AnimatePresence>
        {isFilterModalOpen && (
          <div className={styles.filterModalOverlay} onClick={() => setIsFilterModalOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.15 }}
              className={styles.filterModalCard}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.filterModalHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Filter size={16} color="#2563eb" />
                  <h3 className={styles.filterModalTitle}>Filter Orders</h3>
                  {(() => {
                    const draftCount = (draftSearch.trim() ? 1 : 0) +
                      (draftPaymentFilter !== 'all' ? 1 : 0) +
                      (draftStatusFilter !== 'all' ? 1 : 0) +
                      (draftSortBy !== 'newest' ? 1 : 0) +
                      (draftDateFilter !== 'all' ? 1 : 0);
                    return draftCount > 0 ? (
                      <span className={styles.filterBadgeCount}>{draftCount} active</span>
                    ) : null;
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => setIsFilterModalOpen(false)}
                  className={styles.modalCloseBtn}
                >
                  <X size={15} />
                </button>
              </div>

              <div className={styles.filterModalBody}>
                {/* Search */}
                <div className={styles.filterGroup}>
                  <label className={styles.filterLabel}>Search Orders</label>
                  <div className={styles.modalSearchWrap}>
                    <Search size={14} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Order #, Customer, Phone, Table..."
                      value={draftSearch}
                      onChange={(e) => setDraftSearch(e.target.value)}
                      className={styles.modalSearchInput}
                    />
                    {draftSearch && (
                      <button type="button" onClick={() => setDraftSearch('')} className={styles.clearBtn}>
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Grid for Selects */}
                <div className={styles.filterGrid}>
                  {/* Payment */}
                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Payment Status</label>
                    <select
                      value={draftPaymentFilter}
                      onChange={(e) => setDraftPaymentFilter(e.target.value)}
                      className={styles.modalSelectField}
                    >
                      <option value="all">All Payments</option>
                      <option value="paid">Paid Only</option>
                      <option value="unpaid">Unpaid</option>
                      <option value="upi">UPI / QR</option>
                      <option value="cash">Cash</option>
                      <option value="card">Credit/Debit Card</option>
                      <option value="khata">Khata / Credit</option>
                    </select>
                  </div>

                  {/* Order Status */}
                  <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>Order Status</label>
                    <select
                      value={draftStatusFilter}
                      onChange={(e) => setDraftStatusFilter(e.target.value)}
                      className={styles.modalSelectField}
                    >
                      <option value="all">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready for Pickup/Serve</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  {/* Date Range */}
                  <div className={styles.filterGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.filterLabel}>Date Range</label>
                    <select
                      value={draftDateFilter}
                      onChange={(e) => setDraftDateFilter(e.target.value)}
                      className={styles.modalSelectField}
                    >
                      <option value="all">All Dates (Lifetime)</option>
                      <option value="today">Today</option>
                      <option value="yesterday">Yesterday</option>
                      <option value="this_week">This Week</option>
                      <option value="last_7_days">Last 7 Days</option>
                      <option value="this_month">This Month</option>
                      <option value="custom">Custom Date Range</option>
                    </select>

                    {draftDateFilter === 'custom' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
                        <div>
                          <label style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, display: 'block', marginBottom: '3px' }}>From Date</label>
                          <input
                            type="date"
                            value={draftStartDate}
                            onChange={(e) => setDraftStartDate(e.target.value)}
                            className={styles.modalSelectField}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, display: 'block', marginBottom: '3px' }}>To Date</label>
                          <input
                            type="date"
                            value={draftEndDate}
                            onChange={(e) => setDraftEndDate(e.target.value)}
                            className={styles.modalSelectField}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sorting */}
                  <div className={styles.filterGroup} style={{ gridColumn: '1 / -1' }}>
                    <label className={styles.filterLabel}>Sort By</label>
                    <select
                      value={draftSortBy}
                      onChange={(e) => setDraftSortBy(e.target.value)}
                      className={styles.modalSelectField}
                    >
                      <option value="newest">Newest First</option>
                      <option value="highest_amount">Highest Amount</option>
                      <option value="lowest_amount">Lowest Amount</option>
                      <option value="oldest">Oldest First</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className={styles.filterModalFooter}>
                <button
                  type="button"
                  onClick={resetFilters}
                  className={styles.filterResetBtn}
                  disabled={!hasActiveFilters && !draftSearch && draftPaymentFilter === 'all' && draftStatusFilter === 'all' && draftSortBy === 'newest' && draftDateFilter === 'all'}
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className={styles.filterApplyBtn}
                  disabled={isLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  {isLoading ? <RefreshCw size={13} className="animate-spin" /> : <Filter size={13} />}
                  <span>{isLoading ? 'Applying...' : 'Apply Filter'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CancelDispositionModal
        isOpen={Boolean(cancelTargetOrder)}
        order={cancelTargetOrder}
        onClose={() => setCancelTargetOrder(null)}
        onConfirm={handleConfirmCancelWithDisposition}
        isSubmitting={isCancellingOrder}
      />
    </div>
  );
}
