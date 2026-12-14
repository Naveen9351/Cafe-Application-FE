import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Camera, FileText, Plus, Search, Trash2, Edit3, LayoutDashboard, ShoppingBag, QrCode, BarChart3, X, LogOut, Loader, TrendingUp, IndianRupee,
  UtensilsCrossed, Coffee, Pizza, Sandwich, IceCream, GlassWater, Martini, Cake, Soup, Cookie, Grid,
  ChefHat, Truck, UserCheck, Share2, Sparkles, Upload, ImagePlus, ImageIcon, Settings, Bell, HelpCircle, Volume2, Volume1, VolumeX, Play,
  TrendingDown, CheckSquare, Square, Download, Filter, Star, Clock, Check, ArrowUpRight, Flame, Layers,
  ChevronRight, ChevronLeft, ChevronDown, ChevronUp, RefreshCw, Smartphone, CreditCard, Calendar, Percent, DollarSign, AlertTriangle, CheckCircle2,
  Activity, Zap, Eye, ArrowRight, ShieldCheck, Award, Users, Receipt, PieChart, Minus, BookOpen, Menu as MenuIcon, Globe, Banknote, Lock, MessageSquare, Printer, Package
} from 'lucide-react';
import { MODULE_KEYS, getEffectiveTenantModules, getModuleDef, hasModuleAccess } from '../config/subscriptionPlans';
import toast, { Toaster, ToastBar } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import QRCodeComponent from './QRCodeComponent';
import VegNonVegBadge from './common/VegNonVegBadge';
import TableOperationsHub from './TableOperationsHub';
import POSTerminal from './petpooja/POSTerminal';
import KOTMonitor from './petpooja/KOTMonitor';
import OrdersManagement from './petpooja/OrdersManagement';
import CRMLoyalty from './petpooja/CRMLoyalty';
import OnlineAggregators from './petpooja/OnlineAggregators';
import RestaurantSettings from './RestaurantSettings';
import StaffManager from './StaffManager';
import ReportsSuite from './ReportsSuite';
import SalesSummary from './SalesSummary';
import KhataLedger from './KhataLedger';
import InventoryMasterHub from './inventory/InventoryMasterHub';
import VendorKhataPage from './inventory/VendorKhataPage';
import WastageSpoilageHub from './inventory/WastageSpoilageHub';
import MenuRecipeDrawerSection from './inventory/MenuRecipeDrawerSection';
import CancelDispositionModal from './inventory/CancelDispositionModal';
import SupportModal from './SupportModal';
import CafeAICopilotChatbot, { KHUSHI_AVATAR_URL } from './CafeAICopilotChatbot';
import { TableMatrixSkeleton, MetricsGridSkeleton, DishGridSkeleton, ShimmerBlock } from './common/SkeletonLoader';
import skeletonStyles from './common/SkeletonLoader.module.css';
import styles from './AdminPanel.module.css';
import BrandLogo from './BrandLogo';
import { computeFinancialTelemetry, isOrderPaid, isOrderCancelled, isOrderActive, getOrderEffectiveAmount, getIstDateKey, getIstHours, parseYmdLocal } from '../utils/financialTelemetryEngine';
import CinematicLoader from './common/CinematicLoader';
import { resolveFoodImage, getSafeDishImage, DEFAULT_FOOD_IMAGE, LEGACY_EGG_DEFAULT_MARKER } from '../utils/foodImageResolver';
import usePWAInstall from '../hooks/usePWAInstall';
import PWAInstallModal from './pwa/PWAInstallModal';
import { API_URL as API } from '../config/api';
import { useTranslation } from '../utils/translations';
import { playOrderChime, getAudioSettings, saveAudioSettings, previewTone, TONE_OPTIONS } from '../utils/audioChime';
import { formatIndianCurrency } from '../utils/currencyFormatter';
import { formatTableBadge } from './common/TableBadge';
import { openWhatsappBill } from '../utils/whatsappBillSender';
import { printOrderBill } from '../utils/billPrinter';

// Standard Categories (No dummy categories: only real categories added by the cafe or imported)
const standardCategories = [
  { id: "all", name: "All Dishes", icon: "UtensilsCrossed", Component: UtensilsCrossed }
];

export const AVAILABLE_CATEGORY_ICONS = [
  { id: 'UtensilsCrossed', label: 'Mains', Component: UtensilsCrossed },
  { id: 'Pizza', label: 'Pizza', Component: Pizza },
  { id: 'Sandwich', label: 'Burgers & Wraps', Component: Sandwich },
  { id: 'Coffee', label: 'Coffee & Tea', Component: Coffee },
  { id: 'Cake', label: 'Desserts', Component: Cake },
  { id: 'GlassWater', label: 'Beverages', Component: GlassWater },
  { id: 'Martini', label: 'Cocktails/Bar', Component: Martini },
  { id: 'Cookie', label: 'Appetizers', Component: Cookie },
  { id: 'Soup', label: 'Soups', Component: Soup },
  { id: 'IceCream', label: 'Ice Cream', Component: IceCream },
  { id: 'Sparkles', label: 'Specials', Component: Sparkles },
  { id: 'Flame', label: 'Grill & Spicy', Component: Flame },
  { id: 'ChefHat', label: 'Chef Specials', Component: ChefHat },
  { id: 'Layers', label: 'Combos', Component: Layers },
  { id: 'Star', label: 'Popular', Component: Star }
];

const CATEGORY_ICON_MAP = {
  UtensilsCrossed,
  Sparkles,
  Cookie,
  Cake,
  GlassWater,
  Sandwich,
  Pizza,
  Coffee,
  Soup,
  Martini,
  IceCream,
  Grid,
  Flame,
  ChefHat,
  Layers,
  Star
};

export const toCategorySlug = (str = '') => {
  const clean = String(str).trim();
  const slug = clean.toLowerCase().replace(/\s+/g, '-').replace(/[^\p{L}\p{M}\p{N}\-_]+/gu, '');
  return slug && slug !== '-' ? slug : `cat_${Date.now()}`;
};

export const detectCategoryIcon = (name = '') => {
  const n = String(name).toLowerCase();
  if (n.includes('tea') || n.includes('chai') || n.includes('चाय') || n.includes('कॉफी') || n.includes('coffee') || n.includes('latte') || n.includes('cappuccino')) return 'Coffee';
  if (n.includes('pizza') || n.includes('पिज़्ज़ा') || n.includes('पिज्जा')) return 'Pizza';
  if (n.includes('burger') || n.includes('बर्गर') || n.includes('sandwich') || n.includes('सैंडविच') || n.includes('रोल') || n.includes('wrap') || n.includes('roll')) return 'Sandwich';
  if (n.includes('soup') || n.includes('सूप') || n.includes('chinese') || n.includes('चाउमीन') || n.includes('chowmein') || n.includes('noodles') || n.includes('नूडल्स')) return 'Soup';
  if (n.includes('dessert') || n.includes('cake') || n.includes('मिठाई') || n.includes('केक') || n.includes('sweet') || n.includes('pastry')) return 'Cake';
  if (n.includes('ice cream') || n.includes('आइसक्रीम') || n.includes('shake') || n.includes('शेक')) return 'IceCream';
  if (n.includes('drink') || n.includes('beverage') || n.includes('शरबत') || n.includes('जूस') || n.includes('juice') || n.includes('cold drink') || n.includes('पानी')) return 'GlassWater';
  if (n.includes('mocktail') || n.includes('cocktail') || n.includes('मॉकटेल')) return 'Martini';
  if (n.includes('snack') || n.includes('नाश्ता') || n.includes('चाट') || n.includes('समोसा') || n.includes('कचौड़ी') || n.includes('पकौड़े')) return 'Cookie';
  if (n.includes('spicy') || n.includes('तंदूर') || n.includes('tandoor') || n.includes('tikka') || n.includes('टिक्का')) return 'Flame';
  if (n.includes('special') || n.includes('स्पेशल') || n.includes('combo') || n.includes('कॉम्बो')) return 'Sparkles';
  if (n.includes('thali') || n.includes('थाली') || n.includes('chef') || n.includes('रसोई')) return 'ChefHat';
  return 'UtensilsCrossed';
};

export const LEGACY_DUMMY_CATEGORY_KEYS = new Set([]);

export const isLegacyDummyCategory = () => false;

export const getCategoryIconComponent = (cat) => {
  if (cat && typeof cat.Component === 'function') {
    return cat.Component;
  }
  if (cat && cat.icon && typeof cat.icon === 'string' && CATEGORY_ICON_MAP[cat.icon]) {
    return CATEGORY_ICON_MAP[cat.icon];
  }
  return UtensilsCrossed;
};

const itemMatchesCategory = (item, catId, customCats = []) => {
  if (!catId || catId === 'all') return true;
  const targetId = String(catId).toLowerCase().trim();
  const itemCatId = String(item.categoryId || item.category || '').toLowerCase().trim().replace(/\s+/g, '-');
  const itemCatName = String(item.category || '').toLowerCase().trim();

  // 1. Direct match by category ID or normalized slug
  if (itemCatId === targetId || itemCatName === targetId) return true;

  // 2. Match against category object by ID, exact name, or exact alias
  const allCats = customCats && customCats.length > 0 ? customCats : standardCategories;
  const catObj = allCats.find(c => c.id === catId || (c.name && c.name.toLowerCase() === targetId));
  if (catObj) {
    const cId = String(catObj.id || '').toLowerCase().trim();
    const cName = String(catObj.name || '').toLowerCase().trim();
    if (itemCatId === cId || itemCatName === cName || itemCatName === cId) return true;

    // Strict exact alias equality ONLY - never loose substring .includes()
    if (catObj.aliases && Array.isArray(catObj.aliases)) {
      return catObj.aliases.some(a => {
        const cleanA = String(a).toLowerCase().trim();
        return cleanA === itemCatId || cleanA === itemCatName;
      });
    }
  }
  return false;
};

export const getCustomerFirstName = (customerNameOrObj, fallback = '') => {
  if (!customerNameOrObj) return fallback;
  let fullName = '';
  if (typeof customerNameOrObj === 'object') {
    fullName = customerNameOrObj.name || customerNameOrObj.fullName || customerNameOrObj.customerName || '';
  } else {
    fullName = String(customerNameOrObj);
  }
  const clean = fullName.trim();
  if (!clean || clean.toLowerCase() === 'guest' || clean.toLowerCase() === 'walk-in guest' || clean.toLowerCase() === 'walk-in customer' || clean.toLowerCase() === 'undefined' || clean.toLowerCase() === 'null') {
    return fallback;
  }
  const firstName = clean.split(/\s+/)[0];
  return firstName || fallback;
};

export const getOrderAmount = (ord) => getOrderEffectiveAmount(ord);

export const getValidFoodImage = (item) => {
  const img = item?.image;
  if (
    img &&
    !img.toLowerCase().includes('policy') &&
    !img.toLowerCase().includes('document') &&
    !img.toLowerCase().includes('reminder') &&
    !img.includes('pollinations.ai') &&
    !img.includes(LEGACY_EGG_DEFAULT_MARKER) &&
    (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('/uploads') || img.startsWith('/assets/') || img.startsWith('data:image'))
  ) {
    return img;
  }
  return resolveFoodImage(item?.name || 'dish', item?.category || 'general', item?.isVeg !== false);
};

export default function AdminPanel() {
  const { user, tenantId, socket, logout } = useAuth();
  const navigate = useNavigate();

  const {
    isInstallable,
    isInstalled,
    isStandalone,
    isIOS,
    isAndroid,
    isOnline,
    isModalOpen,
    setIsModalOpen,
    promptInstall,
    deferredPrompt
  } = usePWAInstall();

  const [posSelectedTable, setPosSelectedTable] = useState(null);
  const [pendingServiceRequests, setPendingServiceRequests] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openSidebarGroups, setOpenSidebarGroups] = useState({
    inventory: false,
    customers: false,
    reports: false,
  });

  useEffect(() => {
    if (['inventory', 'wastage', 'vendor-khata'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, inventory: true }));
    } else if (['crm', 'khata'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, customers: true }));
    } else if (['reports', 'sales-summary'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, reports: true }));
    }
  }, [activeTab]);

  const toggleSidebarGroup = (groupKey) => {
    setOpenSidebarGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const renderSidebarGroup = (groupKey, groupLabel, GroupIcon, items) => {
    if (!items || items.length === 0) return null;

    // Smart rule: if only 1 item in the group is enabled, show it directly without a group wrapper
    if (items.length === 1) {
      const single = items[0];
      const SingleIcon = single.icon;
      return (
        <button
          key={single.id}
          className={`${styles.navLink} ${activeTab === single.id ? styles.activeNavLink : ''}`}
          onClick={() => handleTabChange(single.id)}
          title={single.title}
        >
          <SingleIcon size={18} /> {!sidebarCollapsed && <span>{single.label}</span>}
        </button>
      );
    }

    const isOpen = openSidebarGroups[groupKey];
    return (
      <div key={groupKey}>
        <button
          className={styles.navLink}
          onClick={() => toggleSidebarGroup(groupKey)}
          title={groupLabel}
          style={{ width: '100%', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <GroupIcon size={18} /> {!sidebarCollapsed && <span>{groupLabel}</span>}
          </span>
          {!sidebarCollapsed && (isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />)}
        </button>

        {!sidebarCollapsed && isOpen && (
          <div
            style={{
              marginLeft: 18,
              paddingLeft: 10,
              borderLeft: '1.5px solid rgba(99, 102, 241, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              marginTop: 2,
              marginBottom: 4,
            }}
          >
            {items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`${styles.navLink} ${activeTab === item.id ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange(item.id)}
                  title={item.title}
                  style={{ padding: '8px 12px', fontSize: '0.88rem' }}
                >
                  <ItemIcon size={16} /> <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPwaBanner, setShowPwaBanner] = useState(true);
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Responsive Table Matrix layout: 5-5 grid on big screens, 4-4 grid on smaller screens
  const [isLargeScreen, setIsLargeScreen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1280;
    }
    return true;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth >= 1280);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Cinematic Intro-to-Dashboard Loading Transition State
  const [isInitialDashboardReady, setIsInitialDashboardReady] = useState(false);
  const [cinematicLoaderCompleted, setCinematicLoaderCompleted] = useState(false);

  useEffect(() => {
    // Fallback ready timer in case cafe has 0 orders or 0 tables
    const readyTimer = setTimeout(() => {
      setIsInitialDashboardReady(true);
    }, 950);
    return () => clearTimeout(readyTimer);
  }, []);

  const [tenantInfo, setTenantInfo] = useState(null);

  // Internationalization / Bilingual UI (English & Hindi)
  const { t, lang, isHindi, toggleLanguage, setLanguage: setAppLanguage } = useTranslation();

  // Sync tenant default language if present
  useEffect(() => {
    if (tenantInfo?.settings?.language && !localStorage.getItem('serviq_language')) {
      setAppLanguage(tenantInfo.settings.language);
    }
  }, [tenantInfo?.settings?.language, setAppLanguage]);

  // Audio Notification State & Quick Popover
  const [audioSettings, setAudioSettings] = useState(() => getAudioSettings());
  const [showSoundPopover, setShowSoundPopover] = useState(false);
  const soundPopoverRef = useRef(null);

  // Sync with global audio setting change events
  useEffect(() => {
    const handleAudioChange = (e) => {
      if (e.detail) {
        setAudioSettings(e.detail);
      } else {
        setAudioSettings(getAudioSettings());
      }
    };
    window.addEventListener('serviq_audio_settings_changed', handleAudioChange);
    return () => window.removeEventListener('serviq_audio_settings_changed', handleAudioChange);
  }, []);

  // Close Sound Popover on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (soundPopoverRef.current && !soundPopoverRef.current.contains(e.target)) {
        setShowSoundPopover(false);
      }
    };
    if (showSoundPopover) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showSoundPopover]);

  const handleToggleMute = () => {
    const nextMuted = !audioSettings.muted;
    const nextVol = nextMuted ? 0 : (audioSettings.volume === 0 ? 7 : audioSettings.volume);
    saveAudioSettings({ muted: nextMuted, volume: nextVol });
    setAudioSettings(prev => ({ ...prev, muted: nextMuted, volume: nextVol }));
    if (!nextMuted) {
      previewTone(audioSettings.tone, nextVol);
    }
  };

  const handleVolumeChange = (newVol) => {
    const v = Number(newVol);
    const isMute = v === 0;
    saveAudioSettings({ volume: v, muted: isMute });
    setAudioSettings(prev => ({ ...prev, volume: v, muted: isMute }));
    if (!isMute) {
      previewTone(audioSettings.tone, v);
    }
  };

  const handleToneSelect = (toneId) => {
    saveAudioSettings({ tone: toneId });
    setAudioSettings(prev => ({ ...prev, tone: toneId }));
    previewTone(toneId, audioSettings.volume === 0 ? 5 : audioSettings.volume);
  };
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [items, setItems] = useState([]);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  const tenantEffectiveModules = useMemo(() => {
    return getEffectiveTenantModules(tenantInfo?.subscription);
  }, [tenantInfo?.subscription]);

  // Master module tab configuration with permission keys and required module associations
  const ALL_TABS_CONFIG = useMemo(() => [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permKey: 'access_dashboard', requiredModule: MODULE_KEYS.BASIC_DASHBOARD },
    { id: 'pos', label: 'POS Terminal', icon: IndianRupee, permKey: 'access_pos', requiredModule: MODULE_KEYS.POS_TERMINAL },
    { id: 'kds', label: 'Live Orders', icon: ChefHat, permKey: 'access_live_orders', badge: true, requiredModule: MODULE_KEYS.LIVE_ORDERS_KDS },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, permKey: 'access_orders', requiredModule: MODULE_KEYS.ORDERS_MANAGEMENT },
    { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed, permKey: 'access_menu', requiredModule: MODULE_KEYS.MENU_MANAGEMENT },
    { id: 'inventory', label: 'Inventory & BOM', icon: Package, permKey: 'access_menu' },
    { id: 'wastage', label: 'Wastage & Loss', icon: Trash2, permKey: 'access_reports' },
    { id: 'qrcodes', label: 'Table QR Codes', icon: QrCode, permKey: 'access_tables', requiredModule: MODULE_KEYS.TABLE_QR },
    { id: 'crm', label: 'Customer CRM', icon: Users, permKey: 'access_crm', requiredModule: MODULE_KEYS.CUSTOMER_CRM },
    { id: 'staff', label: 'Staff Management', icon: Users, permKey: 'access_staff', requiredModule: MODULE_KEYS.STAFF_MANAGEMENT },
    { id: 'reports', label: 'Reports Suite', icon: BarChart3, permKey: 'access_reports', requiredModule: MODULE_KEYS.REPORTS_EXCEL },
    { id: 'sales-summary', label: 'Item Summary', icon: TrendingUp, permKey: 'access_sales_summary', requiredModule: MODULE_KEYS.ITEM_SUMMARY },
    { id: 'khata', label: 'Customer Khata', icon: BookOpen, permKey: 'access_khata', requiresSetting: 'enableKhata', requiredModule: MODULE_KEYS.KHATA_LEDGER },
    { id: 'vendor-khata', label: 'Vendor Khata', icon: Truck, permKey: 'access_vendor_khata', requiredModule: MODULE_KEYS.KHATA_LEDGER },
    { id: 'settings', label: 'Settings', icon: Settings, permKey: 'access_settings', requiredModule: MODULE_KEYS.SETTINGS_BRANDING },
  ], []);

  // Starter Plan & Table Suite Detection (Starter plan has 0 table UI on dashboard)
  const isStarterPlan = useMemo(() => {
    const plan = (tenantInfo?.subscription?.plan || '').toLowerCase();
    return plan === 'starter' || !hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.TABLE_QR);
  }, [tenantInfo?.subscription]);

  const hasTableSuite = !isStarterPlan && hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.TABLE_QR);

  const activeOperatingMode = tenantInfo?.operatingMode
    || tenantInfo?.settings?.operatingMode
    || tenantInfo?.businessOperatingArchitecture
    || user?.operatingMode
    || user?.tenantId?.operatingMode
    || (JSON.parse(localStorage.getItem('user') || '{}')?.operatingMode)
    || 'dine_in';
  const isCounterBillingOnly = !hasTableSuite
    || activeOperatingMode === 'counter_billing'
    || activeOperatingMode === 'quick_billing'
    || tenantInfo?.settings?.businessMode === 'quick_billing'
    || tenantInfo?.settings?.operatingMode === 'counter_billing'
    || tenantInfo?.operatingMode === 'counter_billing';

  // Compute strictly allowed tabs for current user based on permission bucket, modules and operating mode
  const allowedTabs = useMemo(() => {
    const counterDisallowed = new Set(['qrcodes', 'kds', 'crm', 'staff']);
    const isSuper = user?.role === 'super_admin';

    const isManagerRole = String(user?.role || '').toLowerCase() === 'manager';

    // 1. Strict filtering by active subscription modules:
    // If not super_admin, any tab that requires a module MUST be present in tenantEffectiveModules!
    const modulePermitted = ALL_TABS_CONFIG.filter(t => {
      if (isCounterBillingOnly && counterDisallowed.has(t.id)) return false;
      if (t.id === 'vendor-khata' && !isAdmin && !isManagerRole) return false;
      if (t.requiresSetting && !tenantInfo?.settings?.[t.requiresSetting]) return false;
      if (!isSuper && t.requiredModule && !tenantEffectiveModules.includes(t.requiredModule)) {
        return false;
      }
      return true;
    });

    if (isAdmin) {
      return modulePermitted;
    }

    const perms = user?.permissions || {};
    return modulePermitted.filter(t => {
      if (t.id === 'vendor-khata') return isManagerRole;
      if (t.id === 'sales-summary') return Boolean(perms['access_sales_summary'] || perms['access_reports']);
      if (t.id === 'orders') return Boolean(perms['access_orders'] || perms['access_live_orders']);
      return Boolean(perms[t.permKey]);
    });
  }, [isAdmin, isCounterBillingOnly, user?.role, user?.permissions, tenantInfo?.settings, tenantEffectiveModules, ALL_TABS_CONFIG]);

  const { tab } = useParams();
  const activeTab = useMemo(() => {
    if (!tab) {
      return allowedTabs[0]?.id || 'dashboard';
    }
    const t = tab.toLowerCase();
    const normalized = t === 'live-orders' ? 'kds' : t;
    const isAllowed = allowedTabs.some(item => item.id === normalized);
    return isAllowed ? normalized : (allowedTabs[0]?.id || 'dashboard');
  }, [tab, allowedTabs]);

  const hasAccessToCurrentTab = useMemo(() => {
    if (!tab) return true;
    const t = tab.toLowerCase();
    const normalized = t === 'live-orders' ? 'kds' : t;
    return allowedTabs.some(item => item.id === normalized);
  }, [tab, allowedTabs]);

  // Subscription check: If tenant subscription is deactivated or expired, block all non-super-admin access
  const isSubscriptionBlocked = useMemo(() => {
    if (user?.role === 'super_admin') return false;
    const sub = tenantInfo?.subscription;
    if (!sub) return false;
    if (sub.isActive === false) return true;
    if (sub.endDate && new Date(sub.endDate) < new Date()) return true;
    return false;
  }, [user, tenantInfo]);

  // Auto-redirect user to their first permitted tab if navigating to an unauthorized / disallowed route
  useEffect(() => {
    if (user && allowedTabs.length > 0 && tab) {
      if (user.role !== 'super_admin' && !tenantInfo) return;
      const t = tab.toLowerCase();
      const normalized = t === 'live-orders' ? 'kds' : t;
      const hasPerm = allowedTabs.some(item => item.id === normalized);
      if (!hasPerm) {
        toast.error(`This section is not included in your active plan.`, { id: 'nav-disallowed', icon: '🔒' });
        navigate(`/admin/${allowedTabs[0]?.id || 'dashboard'}`, { replace: true });
      }
    }
  }, [user, allowedTabs, tab, navigate]);

  // When entering POS Terminal, auto-collapse sidebar to maximize billing space (Screen 2)
  useEffect(() => {
    if (activeTab === 'pos') {
      setSidebarCollapsed(true);
    }
  }, [activeTab]);

  const handleTabChange = (newTab) => {
    const normalized = newTab.toLowerCase() === 'live-orders' ? 'kds' : newTab.toLowerCase();
    const isAllowed = allowedTabs.some(t => t.id === normalized);
    if (isAllowed) {
      if (normalized === 'pos') {
        setSidebarCollapsed(true);
      }
      navigate(`/admin/${normalized}`);
    } else {
      toast.error(`This module is not included in your active subscription plan.`, { id: 'tab-blocked', icon: '🔒' });
      navigate(`/admin/${allowedTabs[0]?.id || 'dashboard'}`);
    }
  };
  const setActiveTab = handleTabChange;

  useEffect(() => {
    if (['inventory', 'wastage', 'vendor-khata'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, inventory: true }));
    } else if (['crm', 'khata'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, customers: true }));
    } else if (['reports', 'sales-summary'].includes(activeTab)) {
      setOpenSidebarGroups((prev) => ({ ...prev, reports: true }));
    }
  }, [activeTab]);

  const toggleSidebarGroup = (groupKey) => {
    setOpenSidebarGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const renderSidebarGroup = (groupKey, groupLabel, GroupIcon, items) => {
    if (!items || items.length === 0) return null;

    // Smart rule: if only 1 item in the group is enabled, show it directly without a group wrapper
    if (items.length === 1) {
      const single = items[0];
      const SingleIcon = single.icon;
      return (
        <button
          key={single.id}
          className={`${styles.navLink} ${activeTab === single.id ? styles.activeNavLink : ''}`}
          onClick={() => handleTabChange(single.id)}
          title={single.title}
        >
          <SingleIcon size={18} /> {!sidebarCollapsed && <span>{single.label}</span>}
        </button>
      );
    }

    const isOpen = openSidebarGroups[groupKey];
    return (
      <div key={groupKey}>
        <button
          className={styles.navLink}
          onClick={() => toggleSidebarGroup(groupKey)}
          title={groupLabel}
          style={{ width: '100%', justifyContent: 'space-between' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <GroupIcon size={18} /> {!sidebarCollapsed && <span>{groupLabel}</span>}
          </span>
          {!sidebarCollapsed && (isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />)}
        </button>

        {!sidebarCollapsed && isOpen && (
          <div
            style={{
              marginLeft: 18,
              paddingLeft: 10,
              borderLeft: '1.5px solid rgba(99, 102, 241, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              marginTop: 2,
              marginBottom: 4,
            }}
          >
            {items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`${styles.navLink} ${activeTab === item.id ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange(item.id)}
                  title={item.title}
                  style={{ padding: '8px 12px', fontSize: '0.88rem' }}
                >
                  <ItemIcon size={16} /> <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // User identity metadata for top navbar display
  const userEmail = user?.email || user?.username || (isAdmin ? 'admin@serviq.in' : 'staff@serviq.in');
  const userRoleLabel = (user?.designation || user?.role || (isAdmin ? 'Admin' : 'Staff')).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const userInitials = (user?.name || user?.fullName || userEmail.split('@')[0] || 'U').slice(0, 2).toUpperCase();

  // Dashboard Date Filter State
  const [dateRange, setDateRange] = useState('today'); // 'today', 'this_week', 'this_month', 'custom'
  const dateRangeRef = useRef('today');
  useEffect(() => {
    dateRangeRef.current = dateRange;
  }, [dateRange]);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [appliedCustomStartDate, setAppliedCustomStartDate] = useState('');
  const [appliedCustomEndDate, setAppliedCustomEndDate] = useState('');
  const [isFilterLoading, setIsFilterLoading] = useState(false);

  // AI Menu Card Scan & Bulk Import State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importingFile, setImportingFile] = useState(null);
  const [importingPreviewUrl, setImportingPreviewUrl] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedItems, setExtractedItems] = useState([]);
  const [extractionProgress, setExtractionProgress] = useState(0);
  const [extractionStageText, setExtractionStageText] = useState('');
  const [patienceMessage, setPatienceMessage] = useState('');
  const [isSavingExtracted, setIsSavingExtracted] = useState(false);
  const menuCardInputRef = useRef(null);

  // Dynamic Categories State (loaded from localStorage or defaults)
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem('serviq_custom_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter(c => c && c.id);
          if (filtered.length > 0) return filtered;
        }
      }
    } catch (e) {
      console.log('Error reading custom categories:', e);
    }
    return [{ id: "all", name: "All Dishes", icon: "UtensilsCrossed", Component: UtensilsCrossed }];
  });

  // Alphabetically sorted categories with "All Dishes" always first (A-Z)
  // Strictly user-created categories only: no auto-discovery or hardcoded dummy categories
  const sortedCategories = useMemo(() => {
    if (!categories || !categories.length) {
      return [{ id: 'all', name: 'All Dishes', icon: 'UtensilsCrossed', Component: UtensilsCrossed }];
    }
    const allCat = categories.find(c => c.id === 'all') || { id: 'all', name: 'All Dishes', icon: 'UtensilsCrossed', Component: UtensilsCrossed };
    const userCats = categories
      .filter(c => c && c.id && c.id !== 'all' && c.id !== 'uncategorized' && (c.name || '').toLowerCase() !== 'uncategorized')
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
    return [allCat, ...userCats];
  }, [categories]);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryModalMode, setCategoryModalMode] = useState('add'); // 'add' or 'edit'
  const [editingCategoryData, setEditingCategoryData] = useState(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('UtensilsCrossed');
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isQuickAddCatOpen, setIsQuickAddCatOpen] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');

  const todayStr = useMemo(() => getIstDateKey(), []);

  const handleCustomStartDateChange = (val) => {
    if (val > todayStr) {
      toast.error('Future dates cannot be selected. Please select a past or current date.');
      return;
    }
    setCustomStartDate(val);
    if (customEndDate && customEndDate < val) {
      setCustomEndDate(val);
    }
  };

  const handleCustomEndDateChange = (val) => {
    if (val > todayStr) {
      toast.error('Future dates cannot be selected. Please select a past or current date.');
      return;
    }
    if (customStartDate && val < customStartDate) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }
    setCustomEndDate(val);
  };

  // Menu Management State
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [menuPage, setMenuPage] = useState(1);
  const menuPageSize = 8;
  const [dietaryFilter, setDietaryFilter] = useState('all'); // 'all', 'veg', 'non-veg'
  const [stockFilter, setStockFilter] = useState('all'); // 'all', 'in-stock', 'out-of-stock'
  const [sortOption, setSortOption] = useState('default');
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSavingDish, setIsSavingDish] = useState(false);
  const [drawerRecipes, setDrawerRecipes] = useState({});
  const [inventorySummary, setInventorySummary] = useState(null);
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  // Delete Confirmation Modal State
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Top Header Global Omnisearch Spotlight State
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const [isHeaderSearchOpen, setIsHeaderSearchOpen] = useState(false);
  const searchDropdownRef = useRef(null);

  // Khushi AI Copilot Drawer State
  const [isKhushiOpen, setIsKhushiOpen] = useState(false);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(e.target)) {
        setIsHeaderSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Application Modules & Destinations with Typo-Tolerant Keywords
  const appModules = useMemo(() => [
    {
      id: 'menu',
      label: 'Menu Management',
      keywords: ['menu', 'menu management', 'mune', 'manue', 'manue mangement', 'dishes', 'items', 'catalog', 'food menu', 'categories', 'add dish'],
      icon: UtensilsCrossed,
      desc: 'Dishes catalog, pricing, categories & inventory'
    },
    {
      id: 'pos',
      label: hasTableSuite ? 'POS Terminal & Tables' : 'POS Terminal',
      keywords: ['pos', 'pos terminal', 'terminal', 'billing', 'cashier', 'table billing', 'counter', 'pos billing', 'takeaway', 'dine in'],
      icon: IndianRupee,
      desc: hasTableSuite ? 'Table layout, dine-in orders & fast takeaway checkout' : 'Fast counter POS billing & instant receipt checkout'
    },
    {
      id: 'kds',
      label: 'Live Orders (KDS)',
      keywords: ['live orders', 'kds', 'kitchen', 'kitchen display', 'live', 'cook', 'chef', 'active orders', 'preparation'],
      icon: ChefHat,
      desc: 'Real-time kitchen display queue & order readiness'
    },
    {
      id: 'orders',
      label: 'Orders Directory & History',
      keywords: ['orders', 'order directory', 'all orders', 'order history', 'bills', 'receipts', 'past orders', 'settled'],
      icon: ShoppingBag,
      desc: 'Comprehensive order ledger, customer receipts & bills'
    },
    {
      id: 'reports',
      label: 'Revenue & Sales Reports',
      keywords: ['reports', 'reports suite', 'sales reports', 'revenue reports', 'daily sales', 'financials', 'reprot', 'audit', 'tax'],
      icon: BarChart3,
      desc: 'Financial reports, payment method breakdown & metrics'
    },
    {
      id: 'sales-summary',
      label: 'Item Summary',
      keywords: ['item summary', 'sales summary', 'dish sales', 'category sales', 'excel export', 'daily item sales'],
      icon: TrendingUp,
      desc: 'Date-wise & item-wise sales breakdown, variants & Excel export'
    },
    {
      id: 'staff',
      label: 'Staff Management',
      keywords: ['staff', 'staff management', 'waiters', 'cashiers', 'employees', 'roles', 'team', 'users', 'permissions'],
      icon: UserCheck,
      desc: 'Team permissions, PIN codes, waiter & cashier logins'
    },
    {
      id: 'khata',
      label: 'Customer Khata (Udhari)',
      keywords: ['khata', 'customer khata', 'borrow', 'udhari', 'credit', 'customer credit', 'pending balance', 'due', 'ledger', 'dues'],
      icon: BookOpen,
      desc: 'Track customer credit, settle udhari & balance dues'
    },
    {
      id: 'vendor-khata',
      label: 'Vendor Khata (Udhari)',
      keywords: ['vendor', 'supplier', 'vendor khata', 'supplier khata', 'vendor udhari', 'mandi', 'payables', 'bills', 'advance'],
      icon: Truck,
      desc: 'Track raw material suppliers, purchase bills & vendor dues'
    },
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      keywords: ['dashboard', 'home', 'overview', 'kpi', 'revenue', 'analytics', 'dashbord', 'deshboard'],
      icon: LayoutDashboard,
      desc: 'Live revenue velocity, sales telemetry & peak metrics'
    },
    {
      id: 'tables',
      label: 'Table QR Codes & Hub',
      keywords: ['table qr codes', 'qr', 'tables', 'qr codes', 'table management', 'table ordering', 'dine in', 'hub'],
      icon: QrCode,
      desc: 'Physical dining tables, seatings & printable QR codes'
    },
    {
      id: 'crm',
      label: 'Customer CRM & Loyalty',
      keywords: ['customer crm', 'crm', 'customers', 'loyalty', 'diners', 'customer database', 'patrons', 'points'],
      icon: Users,
      desc: 'Guest database, visit logs, loyalty & phone numbers'
    },
    {
      id: 'settings',
      label: 'Restaurant Settings',
      keywords: ['settings', 'restaurant settings', 'store settings', 'cafe settings', 'config', 'preferences', 'profile', 'tax', 'logo'],
      icon: Settings,
      desc: 'Cafe branding, GST/tax, operating hours & toggles'
    }
  ], []);

  // Filtered Navigation Suggestions & Matched Dishes (Strictly restricted to active subscription screens)
  const searchResults = useMemo(() => {
    const q = headerSearchQuery.trim().toLowerCase();
    const permittedAppModules = appModules.filter(m => allowedTabs.some(t => t.id === m.id));

    if (!q) {
      return {
        pages: permittedAppModules.slice(0, 6),
        dishes: []
      };
    }

    // Match pages with typo tolerance (strictly among permitted screens)
    const matchedPages = permittedAppModules.filter(m => {
      if (m.label.toLowerCase().includes(q)) return true;
      if (m.id.toLowerCase().includes(q)) return true;
      if (m.keywords.some(k => k.includes(q) || q.includes(k))) return true;
      if (q.length >= 3) {
        const cleanQ = q.replace(/[^a-z]/g, '');
        if (cleanQ.startsWith('mun') || cleanQ.startsWith('man') || cleanQ.startsWith('men')) {
          if (m.id === 'menu') return true;
        }
        if (cleanQ.startsWith('rep') || cleanQ.startsWith('sal')) {
          if (m.id === 'reports') return true;
        }
        if (cleanQ.startsWith('stf') || cleanQ.startsWith('staf')) {
          if (m.id === 'staff') return true;
        }
        if (cleanQ.startsWith('khat') || cleanQ.startsWith('udhar')) {
          if (m.id === 'khata') return true;
        }
      }
      return false;
    });

    // Match dishes in menu
    const matchedDishes = (items || []).filter(dish => {
      const name = (dish.name || '').toLowerCase();
      const cat = (dish.category || '').toLowerCase();
      return name.includes(q) || cat.includes(q);
    }).slice(0, 5);

    return { pages: matchedPages, dishes: matchedDishes };
  }, [headerSearchQuery, appModules, items]);

  // Drawer Form State
  const [drawerForm, setDrawerForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'main-courses',
    isVeg: true,
    available: true,
    hasDiscount: false,
    discountType: 'percentage', // 'percentage' or 'amount'
    discountValue: '',
    image: '',
    imageFile: null,
    isOpenMenu: false,
    shiftAvailability: 'all_day',
    nightPrice: '',
    isNightMenu: false,
    isPosOnly: false
  });

  const fileInputRef = useRef(null);

  // Fetch Menu Items from API
  const fetchMenu = async (showLoading = true) => {
    if (showLoading || items.length === 0) {
      setIsMenuLoading(true);
    }
    try {
      const res = await axios.get(`${API}/menu${tenantId ? `?tenantId=${tenantId}&includeUnavailable=true&includePosOnly=true` : '?includeUnavailable=true&includePosOnly=true'}`);
      if (res.data && Array.isArray(res.data)) {
        const enriched = res.data.map(d => ({
          ...d,
          image: getSafeDishImage(d.image, d.name, d.category),
          price: Number(d.price) || 0,
          category: d.category || 'main-courses',
          prepTime: d.prepTime || '15-20 min',
          rating: d.rating || 4.8,
          available: d.isAvailable !== undefined ? d.isAvailable : (d.available !== undefined ? d.available : true),
          isVeg: d.isVeg !== undefined ? d.isVeg : true,
          discount: d.discount || { isDiscounted: false, type: 'percentage', value: 0 }
        }));

        // Deduplicate dishes if an identical name exists with both a valid category and 'uncategorized'
        const validCategoryItems = new Set(
          enriched
            .filter(d => d.category && d.category.toLowerCase() !== 'uncategorized')
            .map(d => String(d.name || '').trim().toLowerCase())
        );

        const deduplicated = enriched.filter(d => {
          const isUncat = !d.category || d.category.toLowerCase() === 'uncategorized';
          const normName = String(d.name || '').trim().toLowerCase();
          if (isUncat && validCategoryItems.has(normName)) {
            return false;
          }
          return true;
        });

        setItems(deduplicated);
      }
    } catch (err) {
      console.log('Fetch menu error:', err.message);
    } finally {
      setIsMenuLoading(false);
    }
  };


  // Dashboard-specific Orders State (Controlled by Dashboard Date Filter only)
  const [dashboardOrders, setDashboardOrders] = useState([]);
  const [activeKpiModal, setActiveKpiModal] = useState(null); // 'gross' | 'net' | 'aov' | 'orders' | null
  const [activePaymentModal, setActivePaymentModal] = useState(null); // 'cash' | 'upi' | 'card' | 'khata' | null
  const [paymentModalStatusTab, setPaymentModalStatusTab] = useState('all'); // 'all' | 'paid' | 'unpaid'
  const [paymentModalSearch, setPaymentModalSearch] = useState('');
  const [selectedPaymentOrder, setSelectedPaymentOrder] = useState(null);
  const [ordersInitialFilter, setOrdersInitialFilter] = useState('all');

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

  // 7-Day Notification History State
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);

  // Fetch Master Orders (unfiltered / latest active & recent) for POS, Tables & KDS
  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await axios.get(`${API}/orders?limit=100`, { headers: { 'x-auth-token': token } });
      if (res.data && Array.isArray(res.data)) {
        setOrders(res.data);
      }
    } catch (err) {
      console.log('Master orders fetch error:', err.message);
    }
  };

  // Fetch Dashboard Orders based on dashboard dateRange filter
  const fetchDashboardOrders = async (overrideRange, overrideStart, overrideEnd) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const activeR = overrideRange || dateRange;
    if (activeR === 'custom') {
      const start = overrideStart !== undefined ? overrideStart : appliedCustomStartDate;
      const end = overrideEnd !== undefined ? overrideEnd : appliedCustomEndDate;
      if (!start || !end) {
        // Do not call API until user chooses both dates and clicks Apply Filter
        return;
      }
    }

    setIsFilterLoading(true);

    try {
      let url = `${API}/orders?range=${activeR}&limit=all`;
      if (activeR === 'custom') {
        const start = overrideStart !== undefined ? overrideStart : appliedCustomStartDate;
        const end = overrideEnd !== undefined ? overrideEnd : appliedCustomEndDate;
        url = `${API}/orders?range=custom&startDate=${start}&endDate=${end}&limit=all`;
      }

      const res = await axios.get(url, { headers: { 'x-auth-token': token } });
      if (res.data && Array.isArray(res.data)) {
        setDashboardOrders(res.data);
      }
    } catch (err) {
      console.log('Dashboard orders fetch error:', err.message);
    } finally {
      setIsFilterLoading(false);
    }
  };

  // Fetch Active Pending Service Requests (Bill requests & Waiter calls)
  const fetchServiceRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const tid = tenantId || user?.tenantId;
      const res = await axios.get(`${API}/tables/service-requests?status=pending${tid ? `&tenantId=${tid}` : ''}`, {
        headers: { 'x-auth-token': token }
      });
      if (Array.isArray(res.data)) {
        setPendingServiceRequests(res.data);
      }
    } catch (e) {
      console.log('Failed to fetch service requests:', e.message);
    }
  };

  const handleResolveServiceRequest = async (reqId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/tables/service-requests/${reqId}`, { status: 'resolved' }, {
        headers: { 'x-auth-token': token }
      });
      setPendingServiceRequests(prev => prev.filter(r => (r._id || r.id) !== reqId));
      fetchTables();
      fetchNotifications();
    } catch (e) {
      console.log('Resolve service request error:', e.message);
    }
  };

  // Fetch 7-Day Notification History
  const fetchNotifications = async () => {
    try {
      setIsLoadingNotifications(true);
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API}/admin/notifications`, {
        headers: { 'x-auth-token': token }
      });
      if (res.data?.notifications) {
        setNotifications(res.data.notifications);
        const readIds = JSON.parse(localStorage.getItem('serviq_read_notifs') || '[]');
        const unread = res.data.notifications.filter(n => !readIds.includes(n.id)).length;
        setUnreadNotifsCount(unread);
      }
    } catch (e) {
      console.log('Failed to fetch notifications:', e.message);
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  const handleOpenNotifications = () => {
    setShowNotificationsDrawer(true);
    fetchNotifications();
    fetchServiceRequests();
  };

  const handleMarkAllNotifsRead = () => {
    const allIds = notifications.map(n => n.id);
    localStorage.setItem('serviq_read_notifs', JSON.stringify(allIds));
    setUnreadNotifsCount(0);
    toast.success('All notifications marked as read');
  };

  // Date-wise separation grouping for Notifications
  const groupedNotifications = useMemo(() => {
    if (!notifications || notifications.length === 0) return [];
    const groups = {};
    const todayStr = new Date().toDateString();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    notifications.forEach((notif) => {
      const d = new Date(notif.timestamp);
      const dStr = d.toDateString();
      let label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      if (dStr === todayStr) {
        label = 'Today';
      } else if (dStr === yesterdayStr) {
        label = 'Yesterday';
      }

      if (!groups[dStr]) {
        groups[dStr] = { dateStr: dStr, label, items: [] };
      }
      groups[dStr].items.push(notif);
    });

    return Object.values(groups);
  }, [notifications]);

  // Real Tables State from Database
  const [tables, setTables] = useState([]);
  const [tableFilterTab, setTableFilterTab] = useState('all'); // 'all', 'available', 'occupied', 'bill'
  const [selectedTableModal, setSelectedTableModal] = useState(null);
  const [tableModalPaymentMethod, setTableModalPaymentMethod] = useState('UPI');
  const [isSettlingTable, setIsSettlingTable] = useState(false);

  // Synchronize cinematic loader exit when initial dashboard data arrives
  useEffect(() => {
    if ((dashboardOrders && dashboardOrders.length > 0) || (tables && tables.length > 0)) {
      setIsInitialDashboardReady(true);
    }
  }, [dashboardOrders?.length, tables?.length]);

  useEffect(() => {
    if (selectedTableModal?.activeOrder) {
      const pm = String(selectedTableModal.activeOrder.paymentMethod || '').trim().toLowerCase();
      if (pm.includes('cash')) {
        setTableModalPaymentMethod('Cash');
      } else {
        setTableModalPaymentMethod('UPI');
      }
    }
  }, [selectedTableModal]);

  // Fetch Tables from API
  const fetchTables = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API}/tables`, {
        headers: { 'x-auth-token': token }
      });
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        setTables(res.data);
      } else {
        setTables([
          { _id: 't1', tableNumber: '1', seatingCapacity: 4, status: 'available' },
          { _id: 't2', tableNumber: '2', seatingCapacity: 4, status: 'available' },
          { _id: 't3', tableNumber: '3', seatingCapacity: 4, status: 'available' },
          { _id: 't4', tableNumber: '4', seatingCapacity: 4, status: 'available' }
        ]);
      }
    } catch (err) {
      console.log('Error fetching tables:', err.message);
      if (tables.length === 0) {
        setTables([
          { _id: 't1', tableNumber: '1', seatingCapacity: 4, status: 'available' },
          { _id: 't2', tableNumber: '2', seatingCapacity: 4, status: 'available' },
          { _id: 't3', tableNumber: '3', seatingCapacity: 4, status: 'available' },
          { _id: 't4', tableNumber: '4', seatingCapacity: 4, status: 'available' }
        ]);
      }
    }
  };

  // Helper: Get ALL active orders for a specific table
  const getActiveOrdersForTable = useCallback((tbl) => {
    if (!tbl) return [];
    const rawNum = String(tbl.tableNumber || tbl.table || '').trim().toLowerCase();
    const numOnly = rawNum.replace(/[^0-9]/g, '');
    return (orders || []).filter(o => {
      if (o.status === 'completed' || o.status === 'cancelled') return false;
      const orderTbl = String(o.tableNumber || o.table || '').trim().toLowerCase();
      const orderNumOnly = orderTbl.replace(/[^0-9]/g, '');
      return orderTbl === rawNum || (numOnly && orderNumOnly && numOnly === orderNumOnly) || orderTbl === `table ${numOnly}`;
    });
  }, [orders]);

  const getActiveOrderForTable = useCallback((tbl) => {
    const list = getActiveOrdersForTable(tbl);
    return list.length > 0 ? list[0] : null;
  }, [getActiveOrdersForTable]);

  const handleSettleTable = async (tableNumber, settleData = {}) => {
    if (!tableNumber) return;
    setIsSettlingTable(true);
    try {
      const token = localStorage.getItem('token');
      let method = settleData.paymentMethod || 'Cash';
      if (typeof method === 'string' && method.trim()) {
        const low = method.trim().toLowerCase();
        if (low.includes('upi') || low.includes('gpay')) method = 'UPI';
        else if (low.includes('card')) method = 'Card';
        else if (low.includes('khata') || low.includes('borrow')) method = 'Khata / Borrow';
        else method = 'Cash';
      }

      await axios.put(`${API}/orders/table/${encodeURIComponent(tableNumber)}/settle`, {
        paymentMethod: method,
        paymentStatus: 'paid',
        discountAmount: Number(settleData.discount) || 0,
        tipAmount: Number(settleData.tip) || 0,
        customerName: settleData.customerName || '',
        customerPhone: settleData.customerPhone || '',
        freeTable: true
      }, {
        headers: { 'x-auth-token': token }
      });
      toast.success(`Table ${tableNumber} settled (${method}) & marked available!`);
      setSelectedTableModal(null);
      fetchOrders();
      fetchTables();
    } catch (err) {
      toast.error('Failed to settle table: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSettlingTable(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    if (newStatus === 'cancelled') {
      const target = orders.find(o => o._id === orderId);
      if (target) {
        setCancelModalOrder(target);
        return;
      }
    }
    try {
      const token = localStorage.getItem('token');
      const existing = orders.find(o => o._id === orderId);
      if (newStatus === 'preparing' && existing?.status === 'pending') {
        await axios.put(`${API}/orders/${orderId}/accept`, {}, {
          headers: { 'x-auth-token': token }
        });
      } else {
        await axios.put(`${API}/orders/${orderId}/status`, { status: newStatus }, {
          headers: { 'x-auth-token': token }
        });
      }
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
      toast.success(`Order status updated to ${newStatus}`);
      if (selectedTableModal && selectedTableModal.activeOrder?._id === orderId) {
        setSelectedTableModal(prev => ({
          ...prev,
          activeOrder: { ...prev.activeOrder, status: newStatus }
        }));
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleAddTableFromHub = async (tableData) => {
    const token = localStorage.getItem('token');
    const res = await axios.post(`${API}/tables`, tableData, {
      headers: { 'x-auth-token': token }
    });
    setTables(prev => [...prev, res.data]);
  };

  const handleDeleteTableFromHub = async (tableId) => {
    if (!window.confirm("Are you sure you want to delete this table?")) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/tables/${tableId}`, {
        headers: { 'x-auth-token': token }
      });
      setTables(prev => prev.filter(t => t._id !== tableId && t.tableNumber !== tableId));
      toast.success("Table deleted successfully");
    } catch (err) {
      toast.error("Failed to delete table");
    }
  };

  useEffect(() => {
    // Fetch Tenant Info with robust fallback
    let tid = tenantId || user?.tenantId;
    if (!tid) {
      try {
        const u = localStorage.getItem('user');
        if (u) tid = JSON.parse(u)?.tenantId;
      } catch (e) { }
    }
    if (tid) {
      axios.get(`${API}/tenants/public/${tid}`)
        .then((res) => {
          if (res.data) {
            const fetchedLogo = res.data.logo || res.data.settings?.logo || localStorage.getItem('restaurant_logo');
            setTenantInfo({
              ...res.data,
              logo: fetchedLogo || null
            });
            if (fetchedLogo) localStorage.setItem('restaurant_logo', fetchedLogo);
            if (res.data.settings?.categories && Array.isArray(res.data.settings.categories)) {
              const serverCats = res.data.settings.categories.filter(c => c && c.id);
              const finalCats = serverCats.length > 0 ? serverCats : [{ id: 'all', name: 'All Dishes', icon: 'UtensilsCrossed' }];
              setCategories(finalCats);
              localStorage.setItem('serviq_custom_categories', JSON.stringify(finalCats));
            }
          }
        })
        .catch((err) => console.log('Tenant info fetch error:', err));
    }

    fetchMenu();
    fetchOrders();
    fetchTables();
    fetchNotifications();
    fetchServiceRequests();
    const authToken = localStorage.getItem('token');
    if (authToken) {
      axios.get(`${API}/inventory`, { headers: { 'x-auth-token': authToken } })
        .then(res => setInventorySummary(res.data?.summary || null))
        .catch(() => {});
    }

    // Live Sockets
    if (socket) {
      socket.on('newOrder', (newOrder) => {
        setOrders((prev) => [newOrder, ...prev]);
        if (dateRangeRef.current !== 'custom') {
          setDashboardOrders((prev) => [newOrder, ...prev]);
        }
        toast.success(`New order received: #${newOrder.orderNumber || newOrder._id?.slice(-5)}`);
        playOrderChime();
        fetchTables();
        fetchNotifications();
      });
      socket.on('orderUpdate', (updatedOrder) => {
        setOrders((prev) => prev.map((order) => (order._id === updatedOrder._id ? updatedOrder : order)));
        setDashboardOrders((prev) => prev.map((order) => (order._id === updatedOrder._id ? updatedOrder : order)));
      });
      socket.on('stock:availability_changed', () => {
        fetchMenu();
        const tkn = localStorage.getItem('token');
        if (tkn) {
          axios.get(`${API}/inventory`, { headers: { 'x-auth-token': tkn } })
            .then(res => setInventorySummary(res.data?.summary || null))
            .catch(() => {});
        }
      });
      socket.on('orderUpdated', (updatedOrder) => {
        setOrders((prev) => prev.map((order) => (order._id === updatedOrder._id ? updatedOrder : order)));
        setDashboardOrders((prev) => prev.map((order) => (order._id === updatedOrder._id ? updatedOrder : order)));
      });

      socket.on('tableServiceAlert', (alert) => {
        try { playOrderChime(); } catch (e) { }
        const isBill = alert.type === 'request_bill';
        const title = isBill ? `💳 Table ${alert.tableNumber} Requested Bill!` : `🛎️ Table ${alert.tableNumber} Called Staff!`;
        const subtitle = isBill
          ? `Total: ₹${alert.amount || 0} • ${alert.paymentMethod || 'UPI'}${alert.customerName ? ` (${alert.customerName})` : ''}`
          : `${alert.customerName || 'Guest Diner'} needs assistance`;

        setPendingServiceRequests((prev) => [alert, ...prev.filter(r => (r._id || r.id) !== (alert._id || alert.id))]);

        toast((t) => (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', minWidth: '240px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{title}</div>
              <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>{subtitle}</div>
            </div>
            <button
              onClick={() => {
                toast.dismiss(t.id);
                if (alert._id || alert.id) {
                  axios.put(`${API}/tables/service-requests/${alert._id || alert.id}`, { status: 'attending' }).catch(() => { });
                }
                if (isBill) {
                  setPosSelectedTable(alert.tableNumber);
                  navigate(`/admin/pos?table=${encodeURIComponent(alert.tableNumber)}`);
                }
              }}
              style={{
                backgroundColor: '#ea580c',
                color: '#fff',
                border: 'none',
                padding: '5px 11px',
                borderRadius: '6px',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isBill ? 'Open POS' : 'Attending'}
            </button>
          </div>
        ), {
          duration: 12000,
          style: { background: '#1e293b', color: '#f8fafc', border: '1.5px solid #ea580c', zIndex: 9999999 }
        });

        fetchTables();
        fetchNotifications();
      });

      socket.on('tableServiceResolved', (data) => {
        if (data?.id) {
          setPendingServiceRequests((prev) => prev.filter(r => (r._id || r.id) !== data.id));
        }
        fetchTables();
        fetchNotifications();
      });

      socket.on('tablesUpdated', () => {
        fetchTables();
        fetchOrders();
      });

      socket.on('ordersRefresh', () => {
        fetchOrders();
        fetchTables();
      });
    }

    return () => {
      if (socket) {
        socket.off('newOrder');
        socket.off('orderUpdate');
        socket.off('tableServiceAlert');
        socket.off('tableServiceResolved');
        socket.off('tablesUpdated');
        socket.off('ordersRefresh');
      }
    };
  }, [user, tenantId, socket]);

  // Dedicated Dashboard Date Filter Hook - updates ONLY dashboardOrders without affecting other tabs
  useEffect(() => {
    // Only auto-fetch for standard ranges. For custom, wait until user clicks Apply Filter
    if (dateRange !== 'custom') {
      fetchDashboardOrders(dateRange);
    }
  }, [dateRange]);

  // Daily Performance Checklist State
  const [checklist, setChecklist] = useState([
    { id: 1, text: 'Morning Station & Inventory Sync', time: '08:00 AM', done: true, overdue: false, category: 'Opening' },
    { id: 2, text: 'Staff Shift Handover & KDS Calibration', time: '02:00 PM', done: false, overdue: false, category: 'Shift' },
    { id: 3, text: 'Review Daily P&L & Recipe Depletions', time: '10:00 PM', done: false, overdue: false, category: 'Closing' }
  ]);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [chartMetricTab, setChartMetricTab] = useState('revenue'); // 'revenue' or 'orders'
  const [chartDisplayType, setChartDisplayType] = useState('area'); // 'area' | 'bar'
  const [hoveredDataPoint, setHoveredDataPoint] = useState(null);

  // Clock ticker for live relative time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Real-time live active kitchen orders across the cafe (NEVER filtered by date filter)
  const liveActiveOrders = useMemo(() => {
    return (orders || []).filter(o => o.status !== 'completed' && o.status !== 'cancelled');
  }, [orders]);
  const liveActiveOrdersCount = liveActiveOrders.length;

  // Real-time NEW orders count for Live Orders badge (strictly matches KDS Column 1)
  const liveNewOrders = useMemo(() => {
    return (orders || []).filter(o => o.status === 'pending' || o.status === 'confirmed');
  }, [orders]);
  const liveNewOrdersCount = liveNewOrders.length;

  // Dynamic Metric Calculations based on real filtered orders & real time buckets from global dateRange
  const metrics = useMemo(() => {
    const targetOrders = dashboardOrders;
    const taxSettings = tenantInfo?.taxSettings || tenantInfo?.settings || {};

    // Single Source of Truth Financial & Telemetry Engine
    const telemetry = computeFinancialTelemetry(targetOrders, taxSettings);
    const {
      completedOrders,
      activeOrders,
      cancelledOrders,
      otherOrders,
      grossSales,
      netSales,
      taxAmount,
      gstRate,
      isTaxEnabled,
      isInclusive,
      activePipelineSales,
      avgTicket,
      estMargin: netProfit,
      marginPercent: profitMarginPercent,
      tenders,
      totalRegisteredCount,
      validOrdersCount
    } = telemetry;

    const totalOrdersCount = totalRegisteredCount;
    const paidOrdersCount = completedOrders.length;

    // Sales Channel Breakdown (Operational / Online vs Cash)
    let onlineSales = 0;
    let onlineOrdersCount = 0;
    let cashSales = 0;
    let cashOrdersCount = 0;

    // Payment Method Breakdown reconciled from verified telemetry
    const paymentBreakdown = {
      UPI: tenders.upi,
      Cash: tenders.cash,
      Card: tenders.card,
      Khata: tenders.khata
    };
    const paymentCounts = { UPI: 0, Cash: 0, Card: 0, Khata: 0 };

      completedOrders.forEach(o => {
        const amt = getOrderEffectiveAmount(o);
        const method = String(o.paymentMethod || '').toLowerCase();
        const isOnline = method.includes('upi') || method.includes('online') || method.includes('card') || o.orderType === 'online' || o.orderType === 'qr';

          if (isOnline) {
            onlineSales += amt;
            onlineOrdersCount += 1;
          } else if (method.includes('cash') || !method) {
            cashSales += amt;
            cashOrdersCount += 1;
          }

      if (method.includes('upi') || method.includes('gpay') || method.includes('phonepe') || method.includes('paytm') || method.includes('qr') || method.includes('online')) {
        paymentCounts.UPI += 1;
      } else if (method.includes('card') || method.includes('debit') || method.includes('credit')) {
        paymentCounts.Card += 1;
      } else if (method.includes('khata') || method.includes('borrow') || method.includes('ledger')) {
        paymentCounts.Khata += 1;
      } else {
        paymentCounts.Cash += 1;
      }
    });

      const occupiedTablesList = tables.filter(t => {
        const rawNum = String(t.tableNumber || '').trim().toLowerCase();
        const numOnly = rawNum.replace(/[^0-9]/g, '');
        return activeOrders.some(o => {
          const orderTbl = String(o.tableNumber || o.table || '').trim().toLowerCase();
          const orderNumOnly = orderTbl.replace(/[^0-9]/g, '');
          return orderTbl === rawNum || (numOnly && orderNumOnly && numOnly === orderNumOnly) || orderTbl === `table ${numOnly}`;
        });
      });
      const occupiedTablesCount = occupiedTablesList.length;

      // Dynamic Time Buckets driven directly by global dashboard dateRange filter
      let timeBuckets = [];

      if (dateRange === 'this_week') {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        // Create buckets for each of the last 7 days ending today
        const now = new Date();
        timeBuckets = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(now);
          d.setDate(now.getDate() - (6 - i));
          const istD = parseYmdLocal(getIstDateKey(d)) || d;
          const dayName = days[istD.getDay()];
          const dateStr = `${istD.getDate()}/${istD.getMonth() + 1}`;
          return {
            label: `${dayName} (${dateStr})`,
            shortLabel: dayName,
            dateKey: getIstDateKey(d),
            revenue: 0,
            orders: 0
          };
        });

        targetOrders.forEach(o => {
          const b = timeBuckets.find(bucket => bucket.dateKey === getIstDateKey(o.createdAt || new Date()));
          if (b) {
            if (isOrderPaid(o)) {
              b.revenue += getOrderAmount(o);
            }
            if (o.status !== 'cancelled') {
              b.orders += 1;
            }
          }
        });
      } else if (dateRange === 'this_month') {
        timeBuckets = [
          { label: 'Week 1 (1-7)', shortLabel: 'W1', startD: 1, endD: 7, revenue: 0, orders: 0 },
          { label: 'Week 2 (8-14)', shortLabel: 'W2', startD: 8, endD: 14, revenue: 0, orders: 0 },
          { label: 'Week 3 (15-21)', shortLabel: 'W3', startD: 15, endD: 21, revenue: 0, orders: 0 },
          { label: 'Week 4 (22-31)', shortLabel: 'W4', startD: 22, endD: 31, revenue: 0, orders: 0 }
        ];

        targetOrders.forEach(o => {
          const d = o.createdAt ? new Date(o.createdAt) : new Date();
          const dateNum = d.getDate();
          const b = timeBuckets.find(bucket => dateNum >= bucket.startD && dateNum <= bucket.endD) || timeBuckets[timeBuckets.length - 1];
          if (b) {
            if (isOrderPaid(o)) {
              b.revenue += getOrderAmount(o);
            }
            if (o.status !== 'cancelled') {
              b.orders += 1;
            }
          }
        });
      } else if (dateRange === 'all') {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const now = new Date();

        // Find earliest order date so we span all historical data dynamically
        let earliestDate = now;
        if (targetOrders.length > 0) {
          targetOrders.forEach(o => {
            if (o.createdAt) {
              const d = new Date(o.createdAt);
              if (!isNaN(d.getTime()) && d < earliestDate) {
                earliestDate = d;
              }
            }
          });
        }

        const startYear = earliestDate.getFullYear();
        const startMonth = earliestDate.getMonth();
        const curYear = now.getFullYear();
        const curMonth = now.getMonth();
        const diffMonths = (curYear - startYear) * 12 + (curMonth - startMonth);
        const totalMonths = Math.min(24, Math.max(6, diffMonths + 1));

        timeBuckets = Array.from({ length: totalMonths }, (_, i) => {
          const d = new Date(now.getFullYear(), now.getMonth() - (totalMonths - 1 - i), 1);
          const mIdx = d.getMonth();
          const y = d.getFullYear();
          return {
            label: `${monthNames[mIdx]} ${y}`,
            shortLabel: totalMonths > 12 ? `${monthNames[mIdx]} '${String(y).slice(2)}` : monthNames[mIdx],
            year: y,
            month: mIdx,
            revenue: 0,
            orders: 0
          };
        });

        targetOrders.forEach(o => {
          const d = o.createdAt ? new Date(o.createdAt) : new Date();
          const b = timeBuckets.find(bucket => bucket.year === d.getFullYear() && bucket.month === d.getMonth());
          if (b) {
            if (isOrderPaid(o)) {
              b.revenue += getOrderAmount(o);
            }
            if (o.status !== 'cancelled') {
              b.orders += 1;
            }
          }
        });
      } else if (dateRange === 'custom') {
        if (appliedCustomStartDate && appliedCustomEndDate) {
          if (appliedCustomStartDate === appliedCustomEndDate) {
            timeBuckets = [
              { label: '12:00 AM - 04:00 AM', shortLabel: '12:00 AM', startH: 0, endH: 3, revenue: 0, orders: 0 },
              { label: '04:00 AM - 08:00 AM', shortLabel: '04:00 AM', startH: 4, endH: 7, revenue: 0, orders: 0 },
              { label: '08:00 AM - 12:00 PM', shortLabel: '08:00 AM', startH: 8, endH: 11, revenue: 0, orders: 0 },
              { label: '12:00 PM - 04:00 PM', shortLabel: '12:00 PM', startH: 12, endH: 15, revenue: 0, orders: 0 },
              { label: '04:00 PM - 08:00 PM', shortLabel: '04:00 PM', startH: 16, endH: 19, revenue: 0, orders: 0 },
              { label: '08:00 PM - 11:59 PM', shortLabel: '08:00 PM', startH: 20, endH: 23, revenue: 0, orders: 0 }
            ];

            targetOrders.forEach(o => {
              const hour = getIstHours(o.createdAt || new Date());
              const b = timeBuckets.find(bucket => hour >= bucket.startH && hour <= bucket.endH) || timeBuckets[timeBuckets.length - 1];
              if (isOrderPaid(o)) {
                b.revenue += getOrderAmount(o);
              }
              if (o.status !== 'cancelled') {
                b.orders += 1;
              }
            });
          } else {
            const s = parseYmdLocal(appliedCustomStartDate) || new Date(appliedCustomStartDate);
            const e = parseYmdLocal(appliedCustomEndDate) || new Date(appliedCustomEndDate);
            const diffDays = Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);

            if (diffDays <= 7) {
              const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
              timeBuckets = Array.from({ length: diffDays }, (_, i) => {
                const d = new Date(s);
                d.setDate(s.getDate() + i);
                const dayName = days[d.getDay()];
                const dateStr = `${d.getDate()}/${d.getMonth() + 1}`;
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const dd = String(d.getDate()).padStart(2, '0');
                return {
                  label: `${dayName} (${dateStr})`,
                  shortLabel: `${d.getDate()}/${d.getMonth() + 1}`,
                  dateKey: `${y}-${m}-${dd}`,
                  revenue: 0,
                  orders: 0
                };
              });

              targetOrders.forEach(o => {
                const b = timeBuckets.find(bucket => bucket.dateKey === getIstDateKey(o.createdAt || new Date()));
                if (b) {
                  if (isOrderPaid(o)) {
                    b.revenue += getOrderAmount(o);
                  }
                  if (o.status !== 'cancelled') {
                    b.orders += 1;
                  }
                }
              });
            } else {
              timeBuckets = [
                { label: 'Period 1', shortLabel: 'P1', fraction: 0.25, revenue: 0, orders: 0 },
                { label: 'Period 2', shortLabel: 'P2', fraction: 0.5, revenue: 0, orders: 0 },
                { label: 'Period 3', shortLabel: 'P3', fraction: 0.75, revenue: 0, orders: 0 },
                { label: 'Period 4', shortLabel: 'P4', fraction: 1.0, revenue: 0, orders: 0 }
              ];
              const totalSpan = Math.max(1, e.getTime() - s.getTime());
              targetOrders.forEach(o => {
                const d = o.createdAt ? new Date(o.createdAt) : new Date();
                const progress = (d.getTime() - s.getTime()) / totalSpan;
                const bIndex = Math.min(3, Math.max(0, Math.floor(progress * 4)));
                if (isOrderPaid(o)) {
                  timeBuckets[bIndex].revenue += getOrderAmount(o);
                }
                if (o.status !== 'cancelled') {
                  timeBuckets[bIndex].orders += 1;
                }
              });
            }
          }
        } else {
          // Fallback: 24-Hour breakdown until user chooses both dates and clicks Apply Filter
          timeBuckets = [
            { label: '12:00 AM - 04:00 AM', shortLabel: '12:00 AM', startH: 0, endH: 3, revenue: 0, orders: 0 },
            { label: '04:00 AM - 08:00 AM', shortLabel: '04:00 AM', startH: 4, endH: 7, revenue: 0, orders: 0 },
            { label: '08:00 AM - 12:00 PM', shortLabel: '08:00 AM', startH: 8, endH: 11, revenue: 0, orders: 0 },
            { label: '12:00 PM - 04:00 PM', shortLabel: '12:00 PM', startH: 12, endH: 15, revenue: 0, orders: 0 },
            { label: '04:00 PM - 08:00 PM', shortLabel: '04:00 PM', startH: 16, endH: 19, revenue: 0, orders: 0 },
            { label: '08:00 PM - 11:59 PM', shortLabel: '08:00 PM', startH: 20, endH: 23, revenue: 0, orders: 0 }
          ];

          targetOrders.forEach(o => {
            const hour = getIstHours(o.createdAt || new Date());
            const b = timeBuckets.find(bucket => hour >= bucket.startH && hour <= bucket.endH) || timeBuckets[timeBuckets.length - 1];
            if (isOrderPaid(o)) {
              b.revenue += getOrderAmount(o);
            }
            if (o.status !== 'cancelled') {
              b.orders += 1;
            }
          });
        }
      } else {
        // Default: 'today' - 24-Hour Breakdown starting from 12:00 AM IST (Midnight)
        timeBuckets = [
          { label: '12:00 AM - 04:00 AM', shortLabel: '12:00 AM', startH: 0, endH: 3, revenue: 0, orders: 0 },
          { label: '04:00 AM - 08:00 AM', shortLabel: '04:00 AM', startH: 4, endH: 7, revenue: 0, orders: 0 },
          { label: '08:00 AM - 12:00 PM', shortLabel: '08:00 AM', startH: 8, endH: 11, revenue: 0, orders: 0 },
          { label: '12:00 PM - 04:00 PM', shortLabel: '12:00 PM', startH: 12, endH: 15, revenue: 0, orders: 0 },
          { label: '04:00 PM - 08:00 PM', shortLabel: '04:00 PM', startH: 16, endH: 19, revenue: 0, orders: 0 },
          { label: '08:00 PM - 11:59 PM', shortLabel: '08:00 PM', startH: 20, endH: 23, revenue: 0, orders: 0 }
        ];

        targetOrders.forEach(o => {
          const hour = getIstHours(o.createdAt || new Date());
          const b = timeBuckets.find(bucket => hour >= bucket.startH && hour <= bucket.endH) || timeBuckets[timeBuckets.length - 1];
          if (isOrderPaid(o)) {
            b.revenue += getOrderAmount(o);
          }
          if (o.status !== 'cancelled') {
            b.orders += 1;
          }
        });
      }

      const maxBucketRev = Math.max(1, ...timeBuckets.map(b => b.revenue));
      const maxBucketOrd = Math.max(1, ...timeBuckets.map(b => b.orders));

      // Peak rush computation
      const peakBucket = [...timeBuckets].sort((a, b) => b.revenue - a.revenue)[0];
      const peakInsight = peakBucket && peakBucket.revenue > 0
        ? `🔥 Peak Rush: ${peakBucket.shortLabel} (₹${peakBucket.revenue.toLocaleString('en-IN')} • ${peakBucket.orders} orders)`
        : null;

      // Dynamic telemetry SVG points for 700x185 canvas
      const bucketCount = timeBuckets.length;
      const xCoords = timeBuckets.map((_, idx) => Math.round(30 + idx * ((700 - 60) / Math.max(1, bucketCount - 1))));

      const revPoints = timeBuckets.map((b, idx) => {
        const y = grossSales > 0 ? Math.round(155 - (b.revenue / maxBucketRev) * 115) : 155;
        return { x: xCoords[idx], y, val: b.revenue, orders: b.orders, label: b.label, shortLabel: b.shortLabel };
      });

      const ordPoints = timeBuckets.map((b, idx) => {
        const y = totalOrdersCount > 0 ? Math.round(155 - (b.orders / maxBucketOrd) * 115) : 155;
        return { x: xCoords[idx], y, val: b.orders, revenue: b.revenue, label: b.label, shortLabel: b.shortLabel };
      });

      // Helper to generate SVG smooth path from points
      const makeSvgPath = (pts) => {
        if (pts.length === 0) return '';
        let path = `M ${pts[0].x},${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          const midX = (prev.x + curr.x) / 2;
          path += ` C ${midX},${prev.y} ${midX},${curr.y} ${curr.x},${curr.y}`;
        }
        return path;
      };

      const revPath = makeSvgPath(revPoints);
      const revAreaPath = `${revPath} L ${xCoords[xCoords.length - 1]},170 L ${xCoords[0]},170 Z`;

      const ordPath = makeSvgPath(ordPoints);
      const ordAreaPath = `${ordPath} L ${xCoords[xCoords.length - 1]},170 L ${xCoords[0]},170 Z`;

      // Dynamic Mini Sparklines for KPI Cards (viewBox 0 0 80 26)
      const makeMiniSparkline = (vals, color) => {
        const maxVal = Math.max(1, ...vals);
        const pts = [
          { x: 0, y: Math.round(22 - ((vals[0] || 0) / maxVal) * 18) },
          { x: 26, y: Math.round(22 - ((vals[1] || 0) / maxVal) * 18) },
          { x: 54, y: Math.round(22 - ((vals[3] || 0) / maxVal) * 18) },
          { x: 80, y: Math.round(22 - ((vals[5] || 0) / maxVal) * 18) }
        ];
        return `M 0,${pts[0].y} Q 26,${pts[1].y} 54,${pts[2].y} T 80,${pts[3].y}`;
      };

      const revSparkline = makeMiniSparkline(timeBuckets.map(b => b.revenue), '#10b981');
      const profitSparkline = makeMiniSparkline(timeBuckets.map(b => b.revenue * 0.42), '#6366f1');
      const ticketSparkline = makeMiniSparkline(timeBuckets.map(b => (b.orders > 0 ? b.revenue / b.orders : 0)), '#d97706');
      const orderSparkline = makeMiniSparkline(timeBuckets.map(b => b.orders), '#0284c7');

      // Top Selling Items breakdown dynamically from paid filtered orders
      const itemMap = {};
      completedOrders.forEach(o => {
        (o.items || []).forEach(it => {
          const name = it.name || it.item?.name || 'Special Dish';
          const qty = it.quantity || 1;
          const price = Number(it.price) || (Number(it.item?.price) || 0);
          if (!itemMap[name]) {
            itemMap[name] = { name, count: 0, revenue: 0 };
          }
          itemMap[name].count += qty;
          itemMap[name].revenue += (qty * price);
        });
      });

      let topSellingItems = Object.values(itemMap)
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);

      if (topSellingItems.length === 0 && items.length > 0) {
        topSellingItems = items.slice(0, 4).map((it) => ({
          name: it.name,
          count: 0,
          revenue: 0
        }));
      }

      const topItemName = topSellingItems[0]?.name || (items[0]?.name || 'Live Menu');

      // Dynamic Category Distribution from paid filtered orders & menu
      const catMap = {};
      completedOrders.forEach(o => {
        (o.items || []).forEach(it => {
          const cat = it.category || it.item?.category || 'Main Courses';
          const amt = (it.quantity || 1) * (Number(it.price) || Number(it.item?.price) || 0);
          catMap[cat] = (catMap[cat] || 0) + amt;
        });
      });

      const totalCatRev = Object.values(catMap).reduce((s, v) => s + v, 0);
      const catColors = ['#6366f1', '#059669', '#d97706', '#0284c7', '#ec4899'];
      let catList = Object.entries(catMap).map(([name, rev], idx) => ({
        name,
        percent: totalCatRev > 0 ? Math.round((rev / totalCatRev) * 100) : 0,
        color: catColors[idx % catColors.length]
      }));

      if (catList.length === 0) {
        catList = [
          { name: 'Main Courses', percent: 0, color: '#6366f1' },
          { name: 'Beverages', percent: 0, color: '#059669' },
          { name: 'Desserts', percent: 0, color: '#d97706' },
          { name: 'Starters', percent: 0, color: '#0284c7' }
        ];
      }

      return {
        grossSales,
        netSales,
        paymentBreakdown,
        paymentCounts,
        onlineSales,
        onlineOrdersCount,
        cashSales,
        cashOrdersCount,
        activePipelineSales,
        profitMarginPercent,
        totalOrdersCount,
        avgTicket,
        netProfit,
        activeOrders,
        occupiedTablesCount,
        completedOrders,
        cancelledOrders,
        otherOrders,
        totalRegisteredCount,
        validOrdersCount,
        taxAmount,
        gstRate,
        isTaxEnabled,
        isInclusive,
        timeBuckets,
        revPoints,
        ordPoints,
        revPath,
        revAreaPath,
        ordPath,
        ordAreaPath,
        revSparkline,
        topItemName,
        topSellingItems,
        catList,
        peakInsight
      };
    }, [orders, dashboardOrders, items, tables, dateRange, appliedCustomStartDate, appliedCustomEndDate, tenantInfo?.settings?.profitMargin]);

    // Drawer Handlers
    const handleOpenAddDrawer = () => {
      setEditingItem(null);
      setDrawerRecipes({});
      setDrawerForm({
        name: '',
        description: '',
        price: '',
        category: selectedCategory === 'all' ? 'main-courses' : selectedCategory,
        isVeg: true,
        available: true,
        hasDiscount: false,
        discountType: 'percentage',
        discountValue: '',
        image: '',
        imageFile: null,
        variants: [],
        isOpenMenu: false,
        shiftAvailability: 'all_day',
        nightPrice: '',
        isNightMenu: false,
        isPosOnly: false
      });
      setIsDrawerOpen(true);
    };

    const handleOpenEditDrawer = (item) => {
      setEditingItem(item);
      setDrawerRecipes({});
      if (item?._id && !String(item._id).startsWith('dish_')) {
        const token = localStorage.getItem('token');
        axios.get(`${API}/recipes/${item._id}`, { headers: { 'x-auth-token': token } })
          .then(res => {
            const list = res.data?.recipes || [];
            const mapped = {};
            list.forEach(r => {
              mapped[r.variantName || 'Default'] = {
                variantName: r.variantName || 'Default',
                trackingEnabled: Boolean(r.trackingEnabled),
                auto86Enabled: r.auto86Enabled !== false,
                itemType: r.itemType || 'recipe',
                directInventoryId: r.directInventoryId?._id || r.directInventoryId || '',
                directQuantity: r.directQuantity || 1,
                ingredients: (r.ingredients || []).map(ing => ({
                  inventoryId: ing.inventoryId?._id || ing.inventoryId || '',
                  quantityInBaseUnit: ing.quantityInBaseUnit || 0,
                  unit: ing.unit || 'g',
                  enableSmartFallback: Boolean(ing.enableSmartFallback),
                  fallbackIngredients: (ing.fallbackIngredients || []).map(fb => ({
                    inventoryId: fb.inventoryId?._id || fb.inventoryId || '',
                    quantityInBaseUnit: fb.quantityInBaseUnit || 0,
                    unit: fb.unit || 'g'
                  }))
                })),
                addonRules: (r.addonRules || []).map(ar => ({
                  addonName: ar.addonName || '',
                  mode: ar.mode || 'add',
                  replaceInventoryId: ar.replaceInventoryId?._id || ar.replaceInventoryId || '',
                  inventoryId: ar.inventoryId?._id || ar.inventoryId || '',
                  quantityInBaseUnit: ar.quantityInBaseUnit || 0,
                  unit: ar.unit || 'g'
                }))
              };
            });
            setDrawerRecipes(mapped);
          })
          .catch(() => {});
      }
      const discount = item.discount || {};
      const itemVariants = Array.isArray(item.variants)
        ? item.variants.map(v => ({ name: v.name || '', price: v.price !== undefined ? String(v.price) : '' }))
        : [];
      setDrawerForm({
        name: item.name,
        description: item.description || '',
        price: String(item.price || ''),
        category: item.category || 'main-courses',
        isVeg: item.isVeg !== undefined ? item.isVeg : true,
        available: item.available !== undefined ? item.available : true,
        hasDiscount: Boolean(discount.isDiscounted),
        discountType: discount.type || 'percentage',
        discountValue: discount.value ? String(discount.value) : '',
        image: (item.image && !item.image.includes(LEGACY_EGG_DEFAULT_MARKER))
          ? item.image
          : resolveFoodImage(item.name, item.category, item.isVeg !== false),
        imageFile: null,
        variants: itemVariants,
        isOpenMenu: Boolean(item.isOpenMenu || item.isPosOnly),
        shiftAvailability: item.shiftAvailability || (item.isNightMenu ? 'night_only' : 'all_day'),
        nightPrice: item.nightPrice ? String(item.nightPrice) : '',
        isNightMenu: Boolean(item.isNightMenu),
        isPosOnly: Boolean(item.isOpenMenu || item.isPosOnly)
      });
      setIsDrawerOpen(true);
    };

    const handleAddVariant = () => {
      setDrawerForm(prev => ({
        ...prev,
        variants: [...(prev.variants || []), { name: '', price: '' }]
      }));
    };

    const handleUpdateVariant = (index, field, val) => {
      setDrawerForm(prev => {
        const updated = [...(prev.variants || [])];
        if (updated[index]) {
          updated[index] = { ...updated[index], [field]: val };
        }
        return { ...prev, variants: updated };
      });
    };

    const handleRemoveVariant = (index) => {
      setDrawerForm(prev => ({
        ...prev,
        variants: (prev.variants || []).filter((_, i) => i !== index)
      }));
    };

    const handleImageFileSelect = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be under 5MB');
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      setDrawerForm(prev => ({
        ...prev,
        image: previewUrl,
        imageFile: file
      }));
    };

    const handleRemoveImage = () => {
      setDrawerForm(prev => ({
        ...prev,
        image: '',
        imageFile: null
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSaveDrawerItem = async (e) => {
      e.preventDefault();
      if (!drawerForm.name.trim() || !drawerForm.price) {
        toast.error('Please provide item name and price');
        return;
      }

      const numPrice = Number(drawerForm.price);
      if (isNaN(numPrice) || numPrice < 0) {
        toast.error('Please enter a valid price (non-negative number)');
        return;
      }

      // Discount validation
      let discountPayload = { isDiscounted: false, type: 'percentage', value: 0 };
      if (drawerForm.hasDiscount) {
        const numDiscount = Number(drawerForm.discountValue);
        if (isNaN(numDiscount) || numDiscount <= 0) {
          toast.error('Please enter a valid discount value greater than 0');
          return;
        }
        if (drawerForm.discountType === 'percentage' && numDiscount >= 100) {
          toast.error('Percentage discount must be less than 100%');
          return;
        }
        if (drawerForm.discountType === 'amount' && numDiscount >= numPrice) {
          toast.error(`Discount amount (₹${numDiscount}) must be strictly less than the original price (₹${numPrice})`);
          return;
        }
        discountPayload = {
          isDiscounted: true,
          type: drawerForm.discountType,
          value: numDiscount
        };
      }

      // Variants validation & packaging
      let validVariants = [];
      if (drawerForm.variants && drawerForm.variants.length > 0) {
        for (let i = 0; i < drawerForm.variants.length; i++) {
          const v = drawerForm.variants[i];
          const vName = String(v.name || '').trim();
          const vPrice = Number(v.price);
          if (!vName && (v.price === '' || v.price === undefined)) {
            // Ignore completely blank row
            continue;
          }
          if (!vName) {
            toast.error(`Please provide a label name for variation #${i + 1}`);
            return;
          }
          if (isNaN(vPrice) || vPrice < 0) {
            toast.error(`Please enter a valid price for variation "${vName}"`);
            return;
          }
          validVariants.push({ name: vName, price: vPrice });
        }
      }

      setIsSavingDish(true);
      const token = localStorage.getItem('token');
      const effectiveTenantId = tenantId || user?.tenantId || tenantInfo?._id || '';

      try {
        const effectiveCategory = drawerForm.isOpenMenu
          ? 'open_menu'
          : (drawerForm.category && drawerForm.category !== 'uncategorized'
            ? drawerForm.category
            : (sortedCategories.find(c => c.id !== 'all' && c.id !== 'uncategorized')?.id || 'main-courses'));

        const formData = new FormData();
        formData.append('name', drawerForm.name.trim());
        formData.append('description', drawerForm.description.trim());
        formData.append('price', numPrice);
        formData.append('category', effectiveCategory);
        formData.append('categoryId', effectiveCategory);
        formData.append('isVeg', drawerForm.isVeg);
        formData.append('isAvailable', drawerForm.available);
        formData.append('discount', JSON.stringify(discountPayload));
        formData.append('variants', JSON.stringify(validVariants));
        if (effectiveTenantId) {
          formData.append('tenantId', effectiveTenantId);
        }
        formData.append('isOpenMenu', drawerForm.isOpenMenu ? 'true' : 'false');
        formData.append('isNightMenu', drawerForm.isNightMenu ? 'true' : 'false');
        if (drawerForm.nightPrice) {
          formData.append('nightPrice', drawerForm.nightPrice);
        }
        formData.append('isPosOnly', (drawerForm.isPosOnly || drawerForm.isOpenMenu || drawerForm.isNightMenu) ? 'true' : 'false');

        if (drawerForm.imageFile) {
          formData.append('image', drawerForm.imageFile);
        } else if (drawerForm.image && !drawerForm.image.startsWith('blob:') && !drawerForm.image.includes('pollinations.ai') && !drawerForm.image.includes(LEGACY_EGG_DEFAULT_MARKER)) {
          formData.append('image', drawerForm.image);
        } else {
          // Fast, reliable pure-veg-safe dish image fallback
          const defaultDishImg = resolveFoodImage(drawerForm.name.trim(), effectiveCategory, drawerForm.isVeg);
          formData.append('image', defaultDishImg);
        }

        const requestHeaders = {
          'x-auth-token': token,
          ...(effectiveTenantId ? { 'x-tenant-id': effectiveTenantId } : {})
        };

        let savedMenuItemId = editingItem?._id;
        if (editingItem && editingItem._id && !editingItem._id.startsWith('dish_')) {
          // Edit existing in backend
          const putRes = await axios.put(`${API}/menu/${editingItem._id}`, formData, {
            headers: requestHeaders
          });
          savedMenuItemId = putRes.data?._id || editingItem._id;
          toast.success(`Updated "${drawerForm.name}"`);
        } else {
          // Add new in backend
          const postRes = await axios.post(`${API}/menu`, formData, {
            headers: requestHeaders
          });
          savedMenuItemId = postRes.data?._id;
          toast.success(`Added "${drawerForm.name}" to menu!`);
        }

        // Save variant-wise Smart BOM recipes if configured
        const recipeEntries = Object.values(drawerRecipes || {});
        if (savedMenuItemId && !String(savedMenuItemId).startsWith('dish_') && recipeEntries.length > 0) {
          await axios.post(`${API}/recipes/bulk`, {
            menuItemId: savedMenuItemId,
            variants: recipeEntries
          }, { headers: requestHeaders }).catch(rErr => {
            console.warn('Recipe save warning:', rErr.message);
          });
        }

        await fetchMenu();
        setIsDrawerOpen(false);
      } catch (err) {
        console.error('Save menu item error:', err);
        const errMsg = err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || err.message || 'Failed to save dish to server';
        toast.error(`Could not save dish: ${errMsg}`);
      } finally {
        setIsSavingDish(false);
      }
    };

    const handleToggleItemAvailability = async (item) => {
      const nextState = !item.available;
      const token = localStorage.getItem('token');

      setItems(prev => prev.map(it => it._id === item._id ? { ...it, available: nextState } : it));
      toast.success(nextState ? `"${item.name}" marked In Stock` : `"${item.name}" marked Out of Stock`);

      if (token && item._id && !item._id.startsWith('dish_')) {
        try {
          await axios.put(`${API}/menu/${item._id}`, { isAvailable: nextState }, {
            headers: { 'x-auth-token': token }
          });
        } catch (err) {
          console.log('Update stock state error:', err.message);
        }
      }
    };

    const confirmDeleteItem = async () => {
      if (!deleteConfirmItem) return;
      setIsDeleting(true);
      const token = localStorage.getItem('token');

      try {
        if (token && deleteConfirmItem._id && !deleteConfirmItem._id.startsWith('dish_')) {
          await axios.delete(`${API}/menu/${deleteConfirmItem._id}`, {
            headers: { 'x-auth-token': token }
          });
        }
        setItems(prev => prev.filter(it => it._id !== deleteConfirmItem._id));
        setSelectedItemIds(prev => prev.filter(id => id !== deleteConfirmItem._id));
        toast.success(`"${deleteConfirmItem.name}" deleted successfully`);
      } catch (err) {
        console.error('Delete item error:', err);
        toast.error('Failed to delete item from server');
      } finally {
        setIsDeleting(false);
        setDeleteConfirmItem(null);
      }
    };

    const handleBulkDelete = async () => {
      if (selectedItemIds.length === 0) return;
      if (!window.confirm(`Delete ${selectedItemIds.length} selected dishes?`)) return;

      const token = localStorage.getItem('token');
      const loadingToast = toast.loading(`Deleting ${selectedItemIds.length} dishes...`);
      const validDbIds = selectedItemIds.filter(id => !id.startsWith('dish_'));
      if (token && validDbIds.length > 0) {
        const batchSize = 10;
        for (let i = 0; i < validDbIds.length; i += batchSize) {
          const batch = validDbIds.slice(i, i + batchSize);
          await Promise.allSettled(
            batch.map(id => axios.delete(`${API}/menu/${id}`, { headers: { 'x-auth-token': token } }))
          );
        }
      }

      setItems(prev => prev.filter(it => !selectedItemIds.includes(it._id)));
      setSelectedItemIds([]);
      toast.dismiss(loadingToast);
      toast.success('Selected dishes deleted successfully');
    };

    const handleBulkSetAvailability = async (newAvailability) => {
      if (selectedItemIds.length === 0) return;
      const token = localStorage.getItem('token');
      setItems(prev => prev.map(it => selectedItemIds.includes(it._id) ? { ...it, available: newAvailability } : it));
      toast.success(`${selectedItemIds.length} dishes marked ${newAvailability ? 'In Stock' : 'Out of Stock'}`);
      for (const id of selectedItemIds) {
        if (token && !id.startsWith('dish_')) {
          try {
            await axios.put(`${API}/menu/${id}`, { isAvailable: newAvailability }, { headers: { 'x-auth-token': token } });
          } catch (e) { }
        }
      }
      setSelectedItemIds([]);
    };

    const handleToggleSelectItem = (itemId) => {
      setSelectedItemIds(prev =>
        prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
      );
    };

    const handleStatusUpdate = async (orderId, status, estimatedTime) => {
      if (status === 'cancelled') {
        const target = orders.find(o => o._id === orderId);
        if (target) {
          setCancelModalOrder(target);
          return;
        }
      }
      try {
        const token = localStorage.getItem('token');
        const existing = orders.find(o => o._id === orderId);
        if (token) {
          if (status === 'preparing' && existing?.status === 'pending') {
            await axios.put(`${API}/orders/${orderId}/accept`, estimatedTime ? { estimatedTime: Number(estimatedTime) } : {}, {
              headers: { 'x-auth-token': token }
            });
          } else {
            const payload = { status };
            if (estimatedTime) payload.estimatedTime = Number(estimatedTime);
            await axios.put(`${API}/orders/${orderId}/status`, payload, { headers: { 'x-auth-token': token } });
          }
        }
      } catch (err) {
        console.log('Update status on server failed, updating local state:', err.message);
      }
      setOrders(prev => prev.map(o => o._id === orderId ? {
        ...o,
        status,
        ...(estimatedTime ? { estimatedTime: Number(estimatedTime) } : {})
      } : o));
      toast.success(`Order status updated to ${status.toUpperCase()}${estimatedTime ? ` (${estimatedTime} min prep)` : ''}`);
    };

    const handleDeleteOrder = async (orderId) => {
      // Orders cannot be deleted — redirect to Granular Cancellation (Restore vs Wastage)
      const target = orders.find(o => o._id === orderId);
      if (target) {
        setCancelModalOrder(target);
      } else {
        toast.error('Orders cannot be deleted. Cancel the order instead.');
      }
    };

    const handleConfirmCancelOrder = async ({ itemDispositions, reason }) => {
      if (!cancelModalOrder) return;
      setIsCancellingOrder(true);
      try {
        const token = localStorage.getItem('token');
        const res = await axios.put(`${API}/orders/${cancelModalOrder._id}/cancel`, {
          itemDispositions,
          reason
        }, { headers: { 'x-auth-token': token } });
        const updated = res.data?.order;
        setOrders(prev => prev.map(o => o._id === cancelModalOrder._id ? (updated || { ...o, status: 'cancelled' }) : o));
        toast.success(`Order cancelled (${res.data?.restoredItemsCount || 0} restored, ₹${res.data?.wastedCost || 0} wastage logged)`);
        setCancelModalOrder(null);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to cancel order');
      } finally {
        setIsCancellingOrder(false);
      }
    };

    const handleToggleChecklist = (id) => {
      setChecklist(prev => prev.map(item =>
        item.id === id ? { ...item, done: !item.done, overdue: false } : item
      ));
    };

    const handleDeleteChecklistItem = (id, e) => {
      if (e) e.stopPropagation();
      setChecklist(prev => prev.filter(item => item.id !== id));
      toast.success('Note removed');
    };

    const handleAddChecklistItem = (e) => {
      e.preventDefault();
      if (!newChecklistText.trim()) return;
      if (checklist.length >= 3) {
        toast.error('Maximum 3 notes allowed at a time to keep dashboard layout neat.', { id: 'max-notes' });
        return;
      }
      const newItem = {
        id: Date.now(),
        text: newChecklistText.trim(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        done: false,
        overdue: false
      };
      setChecklist(prev => [...prev, newItem]);
      setNewChecklistText('');
      toast.success('Task added to checklist');
    };

    // Filtered menu items with multi-dimension filtering and sorting
    const filteredMenuItems = useMemo(() => {
      return items.filter(item => {
        const matchesCat = itemMatchesCategory(item, selectedCategory, categories);
        const searchLower = menuSearchQuery.toLowerCase().trim();
        const matchesSearch = !searchLower ||
          item.name.toLowerCase().includes(searchLower) ||
          (item.description && item.description.toLowerCase().includes(searchLower)) ||
          (item.category && item.category.toLowerCase().includes(searchLower));

        const matchesDiet =
          dietaryFilter === 'all' ? true :
            dietaryFilter === 'veg' ? Boolean(item.isVeg) :
              !item.isVeg;

        const matchesStock =
          stockFilter === 'all' ? true :
            stockFilter === 'in-stock' ? Boolean(item.available) :
              !item.available;

        return matchesCat && matchesSearch && matchesDiet && matchesStock;
      }).sort((a, b) => {
        if (sortOption === 'low-to-high') return a.price - b.price;
        if (sortOption === 'high-to-low') return b.price - a.price;
        if (sortOption === 'discount') {
          const discA = a.discount?.isDiscounted ? (Number(a.discount?.value) || 0) : 0;
          const discB = b.discount?.isDiscounted ? (Number(b.discount?.value) || 0) : 0;
          return discB - discA;
        }
        if (sortOption === 'name') return a.name.localeCompare(b.name);
        return 0;
      });
    }, [items, selectedCategory, categories, menuSearchQuery, dietaryFilter, stockFilter, sortOption]);

    // Reset menu page when filters change
    useEffect(() => {
      setMenuPage(1);
    }, [selectedCategory, menuSearchQuery, dietaryFilter, stockFilter, sortOption]);

    const totalMenuPages = Math.max(1, Math.ceil(filteredMenuItems.length / menuPageSize));
    const paginatedMenuItems = useMemo(() => {
      const startIdx = (menuPage - 1) * menuPageSize;
      return filteredMenuItems.slice(startIdx, startIdx + menuPageSize);
    }, [filteredMenuItems, menuPage, menuPageSize]);

    const isAllFilteredSelected = useMemo(() => {
      if (!filteredMenuItems || filteredMenuItems.length === 0) return false;
      return filteredMenuItems.every(item => selectedItemIds.includes(item._id));
    }, [filteredMenuItems, selectedItemIds]);

    const isSomeFilteredSelected = useMemo(() => {
      if (!filteredMenuItems || filteredMenuItems.length === 0) return false;
      return filteredMenuItems.some(item => selectedItemIds.includes(item._id));
    }, [filteredMenuItems, selectedItemIds]);

    const handleToggleSelectAll = () => {
      if (!filteredMenuItems || filteredMenuItems.length === 0) return;
      if (isAllFilteredSelected) {
        const currentIdsSet = new Set(filteredMenuItems.map(i => i._id));
        setSelectedItemIds(prev => prev.filter(id => !currentIdsSet.has(id)));
      } else {
        const currentIds = filteredMenuItems.map(i => i._id);
        setSelectedItemIds(prev => Array.from(new Set([...prev, ...currentIds])));
      }
    };

    // Category Manager Handlers (Add, Edit, Delete)
    const handleOpenAddCategoryModal = () => {
      setCategoryModalMode('add');
      setEditingCategoryData(null);
      setNewCatName('');
      setNewCatIcon('UtensilsCrossed');
      setIsCategoryModalOpen(true);
    };

    const handleOpenEditCategoryModal = (cat, e) => {
      if (e) e.stopPropagation();
      setCategoryModalMode('edit');
      setEditingCategoryData(cat);
      setNewCatName(cat.name);
      setNewCatIcon(cat.icon || 'UtensilsCrossed');
      setIsCategoryModalOpen(true);
    };

    const handleOpenDeleteCategoryModal = (cat, e) => {
      if (e) e.stopPropagation();
      if (cat.id === 'all') {
        toast.error('Cannot delete "All Items" master catalog tab');
        return;
      }
      setCategoryToDelete(cat);
    };

    const handleExecuteDeleteCategory = () => {
      if (!categoryToDelete) return;
      const catId = categoryToDelete.id;
      const catName = categoryToDelete.name || catId;

      const affectedDishes = items.filter(i => itemMatchesCategory(i, catId, categories));

      // Safely reassign all dishes belonging to this category to 'uncategorized' so they are NEVER lost
      setItems(prev => prev.map(item => {
        if (itemMatchesCategory(item, catId, categories) || item.category === catId || item.category === catName) {
          const updatedItem = { ...item, category: 'uncategorized' };
          if (item._id && !item._id.startsWith('dish_')) {
            const token = localStorage.getItem('token');
            axios.put(`${API}/menu/${item._id}`, { category: 'uncategorized' }, { headers: { 'x-auth-token': token } }).catch(e => { });
          }
          return updatedItem;
        }
        return item;
      }));

      const updated = categories.filter(c => c.id !== catId);
      setCategories(updated);
      persistCategories(updated);
      if (selectedCategory === catId) {
        setSelectedCategory('all');
      }
      setCategoryToDelete(null);
      toast.success(`Category "${catName}" deleted. ${affectedDishes.length} dish(es) preserved in "All Items".`);
    };

    const persistCategories = async (updated) => {
      const cleanCats = (updated || []).filter(c => c && c.id);
      localStorage.setItem('serviq_custom_categories', JSON.stringify(cleanCats));
      try {
        const token = localStorage.getItem('token');
        const tid = tenantId || user?.tenantId || tenantInfo?._id;
        const serializableCats = cleanCats.map(({ Component, ...rest }) => rest);
        if (token) {
          const headers = {
            'x-auth-token': token,
            ...(tid ? { 'x-tenant-id': tid } : {})
          };
          await axios.put(`${API}/tenants/settings`, { categories: serializableCats, tenantId: tid }, { headers })
            .catch((err) => { console.warn('PUT /tenants/settings warning:', err.message); });
          if (tid) {
            await axios.put(`${API}/tenants/${tid}`, {
              categories: serializableCats,
              settings: { ...tenantInfo?.settings, categories: serializableCats }
            }, { headers }).catch((err) => { console.warn('PUT /tenants/:id warning:', err.message); });
          }
        }
      } catch (e) {
        console.log('Persist categories warning:', e.message);
      }
    };

    const handleQuickCreateCategory = async () => {
      const clean = quickCatName.trim();
      if (!clean) {
        toast.error('Please enter a category name');
        return;
      }
      const id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const existing = categories.find(c => c.id === id || c.name.toLowerCase() === clean.toLowerCase());
      if (existing) {
        setDrawerForm(prev => ({ ...prev, category: existing.id }));
        setIsQuickAddCatOpen(false);
        setQuickCatName('');
        toast.success(`Selected existing "${existing.name}" category`);
        return;
      }

      const selectedIconComp = CATEGORY_ICON_MAP['UtensilsCrossed'] || UtensilsCrossed;
      const newCat = {
        id,
        name: clean,
        icon: 'UtensilsCrossed',
        Component: selectedIconComp,
        aliases: [id, clean.toLowerCase()],
        isCustom: true
      };

      const updated = [...categories, newCat];
      setCategories(updated);
      await persistCategories(updated);
      setDrawerForm(prev => ({ ...prev, category: id }));
      setIsQuickAddCatOpen(false);
      setQuickCatName('');
      toast.success(`Category "${clean}" created & added to your prelist!`);
    };

    // ==========================================
    // AI MENU CARD SCAN & BULK IMPORT HANDLERS
    // ==========================================
    const handleSelectMenuCardFile = (file) => {
      if (!file) return;
      const isImage = file.type && file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'));

      if (!isImage && !isPdf) {
        toast.error('Please upload a valid Menu Image (JPG, PNG, WebP) or PDF file');
        return;
      }
      setImportingFile(file);
      if (isImage) {
        try {
          const url = URL.createObjectURL(file);
          setImportingPreviewUrl(url);
        } catch (e) {
          setImportingPreviewUrl('');
        }
      } else {
        setImportingPreviewUrl('pdf');
      }
    };

    const handleImportMenu = async (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!importingFile) {
        toast.error('Please select or upload a menu image or PDF first');
        return;
      }

      const isPdf = importingFile.type === 'application/pdf' || (importingFile.name && importingFile.name.toLowerCase().endsWith('.pdf'));

      setIsExtracting(true);
      setExtractionProgress(8);
      setExtractionStageText(isPdf ? 'Preparing menu PDF pages for document upload...' : 'Uploading & preprocessing menu card image...');

      let progressTimer = null;

      try {
        const token = localStorage.getItem('token');
        const formData = new FormData();
        formData.append('image', importingFile);

        setPatienceMessage('Analyzing menu card... thanks for your patience');

        // Real-time dynamic stage ticker while AI model processes document layout
        let currentPct = 12;
        let elapsedMs = 0;
        progressTimer = setInterval(() => {
          elapsedMs += 350;
          currentPct += Math.max(1, Math.floor((92 - currentPct) * 0.08));
          if (currentPct > 93) currentPct = 93;

          setExtractionProgress(currentPct);

          if (currentPct < 28) {
            setExtractionStageText(isPdf ? 'Uploading menu PDF document to cloud processor...' : 'Uploading menu photo & running contrast enhancement...');
          } else if (currentPct < 52) {
            setExtractionStageText(isPdf ? 'Document AI scanning pages, columns & menu layout...' : 'Vision AI analyzing menu columns, headers & bounding boxes...');
          } else if (currentPct < 72) {
            setExtractionStageText('Extracting dish names, item descriptions & prices in ₹...');
          } else if (currentPct < 86) {
            setExtractionStageText('Detecting dietary flags (Veg / Non-Veg) & categories...');
          } else {
            setExtractionStageText('Enriching dish visual previews & compiling review table...');
          }

          // Friendly reassuring messages during processing
          if (elapsedMs < 3500) {
            setPatienceMessage('Analyzing menu layout... thanks for your patience');
          } else if (elapsedMs < 7500) {
            setPatienceMessage('It may take a little more time for complex menus...');
          } else if (elapsedMs < 12000) {
            setPatienceMessage('Almost there! Extracting dish prices & options...');
          } else if (elapsedMs < 17000) {
            setPatienceMessage('Finalizing item details... thanks for your patience!');
          } else {
            setPatienceMessage('Almost there, preparing your menu review table...');
          }
        }, 350);

        const response = await axios.post(`${API}/ai/extract-menu`, formData, {
          headers: {
            'x-auth-token': token
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const uploadPct = Math.round((progressEvent.loaded / progressEvent.total) * 20);
              setExtractionProgress(Math.max(8, uploadPct));
            }
          }
        });

        if (progressTimer) clearInterval(progressTimer);

        const rawItems = response.data?.menu?.items || response.data?.items || [];

        if (!rawItems || rawItems.length === 0) {
          toast.error('Could not detect dishes. Please try a clearer or higher resolution menu photo.');
          setIsExtracting(false);
          setExtractionProgress(0);
          return;
        }

        setExtractionProgress(96);
        setExtractionStageText(`Detected ${rawItems.length} dishes! Compiling review table...`);

        const enriched = rawItems.map((item, idx) => {
          const rawCat = (item.category || '').trim();
          // Check if this category exists in categories (by id or by name, case-insensitive)
          const matchedCat = categories.find(c =>
            c.id !== 'all' && (
              (c.id && c.id.toLowerCase() === rawCat.toLowerCase()) ||
              (c.name && c.name.toLowerCase() === rawCat.toLowerCase()) ||
              (c.aliases && c.aliases.some(a => String(a).toLowerCase() === rawCat.toLowerCase()))
            )
          );

          const assignedCatName = matchedCat ? matchedCat.name : (rawCat || 'General');

          return {
            id: item.id || `dish_${Date.now()}_${idx}`,
            name: (item.name || `Dish ${idx + 1}`).trim(),
            price: Number(item.price) || 0,
            type: item.type === 'non-veg' ? 'non-veg' : 'veg',
            category: assignedCatName,
            preparationTime: item.preparationTime || 15,
            description: item.description || `Fresh and delicious ${(item.name || '').trim()} prepared to order.`,
            image: (item.image && !item.image.includes('pollinations.ai') && !item.image.includes(LEGACY_EGG_DEFAULT_MARKER))
              ? item.image
              : resolveFoodImage(item.name, assignedCatName, item.type !== 'non-veg')
          };
        });

        // Final complete step
        setTimeout(() => {
          setExtractionProgress(100);
          setExtractionStageText(`Extraction complete! ${enriched.length} dishes detected. Review below.`);
          setExtractedItems(enriched);
          setIsExtracting(false);
          toast.success(`🎉 Detected ${enriched.length} dishes from your menu!`);
        }, 400);

      } catch (err) {
        if (progressTimer) clearInterval(progressTimer);
        console.error('Menu card extraction error:', err);
        toast.error(err?.response?.data?.error || 'AI menu card extraction failed. Please try again.');
        setExtractionProgress(0);
        setIsExtracting(false);
      }
    };

    const handleUpdateExtractedItem = (index, field, value) => {
      setExtractedItems(prev => {
        const updated = [...prev];
        updated[index] = { ...updated[index], [field]: value };
        return updated;
      });
    };

    const handleRemoveExtractedItem = (index) => {
      setExtractedItems(prev => prev.filter((_, idx) => idx !== index));
      toast.success('Dish removed from import batch');
    };

    const handleAddManualExtractedItem = () => {
      const defaultCat = categories[1]?.name || 'General';
      const newItem = {
        id: `dish_${Date.now()}_${extractedItems.length}`,
        name: 'New Dish',
        price: 150,
        type: 'veg',
        category: defaultCat,
        preparationTime: 15,
        description: 'Delicious dish freshly made to order.',
        image: resolveFoodImage('dish', defaultCat, true)
      };
      setExtractedItems(prev => [newItem, ...prev]);
      toast.success('Added new dish to import batch');
    };

    const handleSaveExtracted = async () => {
      if (!extractedItems || extractedItems.length === 0) {
        toast.error('No items in batch to import');
        return;
      }

      setIsSavingExtracted(true);
      const toastId = toast.loading(`Publishing ${extractedItems.length} dishes to your menu catalog...`);

      try {
        const token = localStorage.getItem('token');
        const payload = extractedItems.map(it => {
          const catName = (it.category || 'General').trim();
          const catSlug = toCategorySlug(catName);
          return {
            name: it.name.trim(),
            price: Number(it.price) || 0,
            category: catName,
            categoryId: catSlug,
            type: it.type || 'veg',
            isVeg: it.type !== 'non-veg',
            preparationTime: it.preparationTime || 15,
            description: it.description ? it.description.trim() : `Fresh and delicious ${it.name.trim()}`,
            image: it.image
          };
        });

        const res = await axios.post(`${API}/menu/bulk`, { items: payload }, {
          headers: { 'x-auth-token': token }
        });

        if (res.data?.success) {
          // Automatically check if any category from extracted items is new, and persist it
          const currentCatKeys = new Set(
            categories.map(c => (c.name || c.id || '').toLowerCase().trim())
          );
          const newCatNames = [];

          payload.forEach(item => {
            const catName = item.category.trim();
            const key = catName.toLowerCase();
            const catId = item.categoryId;
            if (catName && !currentCatKeys.has(key) && !currentCatKeys.has(catId.toLowerCase())) {
              currentCatKeys.add(key);
              currentCatKeys.add(catId.toLowerCase());
              const iconKey = detectCategoryIcon(catName);
              const iconComp = CATEGORY_ICON_MAP[iconKey] || UtensilsCrossed;
              newCatNames.push({
                id: catId,
                name: catName,
                icon: iconKey,
                Component: iconComp,
                aliases: [catId.toLowerCase(), key],
                isCustom: true
              });
            }
          });

          if (newCatNames.length > 0) {
            const updatedCats = [...categories, ...newCatNames];
            setCategories(updatedCats);
            await persistCategories(updatedCats);
            console.log(`✨ Created and persisted ${newCatNames.length} new categories from menu import:`, newCatNames.map(c => c.name));
          }

          await fetchMenu();
          setIsImportModalOpen(false);
          setExtractedItems([]);
          setImportingFile(null);
          setImportingPreviewUrl('');
          setExtractionProgress(0);
          toast.success(`🎉 Successfully imported ${payload.length} dishes to your menu!`, { id: toastId });
        } else {
          toast.error('Could not import menu items', { id: toastId });
        }
      } catch (err) {
        console.error('Failed to bulk save menu items:', err);
        toast.error(err?.response?.data?.error || 'Failed to import menu dishes', { id: toastId });
      } finally {
        setIsSavingExtracted(false);
      }
    };

    const handleSaveCategory = (e) => {
      e.preventDefault();
      const cleanName = newCatName.trim();
      if (!cleanName) {
        toast.error('Please enter a category name');
        return;
      }

      const selectedIconComp = CATEGORY_ICON_MAP[newCatIcon] || UtensilsCrossed;

      if (categoryModalMode === 'add') {
        const id = toCategorySlug(cleanName);
        if (categories.some(c => c.id === id || c.name.toLowerCase() === cleanName.toLowerCase())) {
          toast.error('Category with this name already exists');
          return;
        }
        const newCat = {
          id,
          name: cleanName,
          icon: newCatIcon,
          Component: selectedIconComp,
          aliases: [id, cleanName.toLowerCase()],
          isCustom: true
        };
        const updated = [...categories, newCat];
        setCategories(updated);
        persistCategories(updated);
        setSelectedCategory(id);
        toast.success(`Category "${cleanName}" created!`);
      } else if (categoryModalMode === 'edit' && editingCategoryData) {
        const oldId = editingCategoryData.id;
        const oldName = editingCategoryData.name;

        const updated = categories.map(c => {
          if (c.id === editingCategoryData.id) {
            return {
              ...c,
              name: cleanName,
              icon: newCatIcon,
              Component: selectedIconComp,
              aliases: Array.from(new Set([...(c.aliases || []), cleanName.toLowerCase(), oldName.toLowerCase(), oldId]))
            };
          }
          return c;
        });
        setCategories(updated);
        persistCategories(updated);

        // Reassign all dishes in this category to the new category name
        setItems(prev => prev.map(item => {
          if (itemMatchesCategory(item, oldId, categories) || item.category === oldId || item.category === oldName) {
            const updatedItem = { ...item, category: cleanName };
            if (item._id && !item._id.startsWith('dish_')) {
              const token = localStorage.getItem('token');
              axios.put(`${API}/menu/${item._id}`, { category: cleanName }, { headers: { 'x-auth-token': token } }).catch(e => { });
            }
            return updatedItem;
          }
          return item;
        }));

        toast.success(`Category renamed to "${cleanName}" and dishes updated!`);
      }
      setIsCategoryModalOpen(false);
      setNewCatName('');
    };

    const handleDeleteCategory = async (catId, e) => {
      if (e) e.stopPropagation();
      if (catId === 'all') {
        toast.error('Cannot delete "All Dishes" master catalog tab');
        return;
      }
      const catToDelete = categories.find(c => c.id === catId || (c.name && c.name.toLowerCase() === String(catId).toLowerCase()));
      const catName = catToDelete?.name || catId;

      const affectedDishes = items.filter(i => itemMatchesCategory(i, catId, categories));
      const confirmMsg = affectedDishes.length > 0
        ? `Delete category "${catName}"?\n\n${affectedDishes.length} dish(es) in this category will be preserved safely in "All Dishes" as Uncategorized. You can reassign them to any category anytime.`
        : `Are you sure you want to delete category "${catName}"?`;

      if (!window.confirm(confirmMsg)) return;

      // Safely reassign all dishes belonging to this category to 'uncategorized' so they are NEVER lost
      setItems(prev => prev.map(item => {
        if (itemMatchesCategory(item, catId, categories) || item.category === catId || item.category === catName) {
          const updatedItem = { ...item, category: 'uncategorized' };
          if (item._id && !item._id.startsWith('dish_')) {
            const token = localStorage.getItem('token');
            axios.put(`${API}/menu/${item._id}`, { category: 'uncategorized' }, { headers: { 'x-auth-token': token } }).catch(e => { });
          }
          return updatedItem;
        }
        return item;
      }));

      const updated = categories.filter(c =>
        c.id !== catId &&
        String(c.id).toLowerCase() !== String(catId).toLowerCase() &&
        String(c.name || '').toLowerCase() !== String(catName).toLowerCase()
      );
      setCategories(updated);
      if (selectedCategory === catId) {
        setSelectedCategory('all');
      }
      await persistCategories(updated);
      toast.success(`Category "${catName}" deleted.`);
    };

    const handleSaveTenantSettings = async (updatedSettings) => {
      const token = localStorage.getItem('token');
      const rawTid = tenantId || user?.tenantId || tenantInfo?._id || tenantInfo?.id;
      const tid = typeof rawTid === 'object' && rawTid !== null ? (rawTid._id || rawTid.id) : rawTid;
      if (!token || !tid) {
        throw new Error('Missing authentication or restaurant tenant ID');
      }
      const res = await axios.put(`${API}/tenants/${tid}`, updatedSettings, {
        headers: { 'x-auth-token': token }
      });
      const savedTenant = res?.data;
      const logoToSave = updatedSettings.logo || updatedSettings.settings?.logo || savedTenant?.logo;
      if (logoToSave) {
        localStorage.setItem('restaurant_logo', logoToSave);
      }
      setTenantInfo(prev => {
        if (savedTenant && (savedTenant._id || savedTenant.settings)) {
          return {
            ...prev,
            ...savedTenant,
            settings: {
              ...(prev?.settings || {}),
              ...(savedTenant.settings || {})
            },
            logo: logoToSave || savedTenant.logo || prev?.logo
          };
        }
        const prevSettings = prev?.settings || {};
        const newSettings = updatedSettings.settings || {};
        return {
          ...prev,
          ...updatedSettings,
          settings: {
            ...prevSettings,
            ...newSettings,
            enableEstimatedPrepTime: updatedSettings.enableEstimatedPrepTime !== undefined
              ? updatedSettings.enableEstimatedPrepTime
              : (newSettings.enableEstimatedPrepTime !== undefined ? newSettings.enableEstimatedPrepTime : prevSettings.enableEstimatedPrepTime),
            enableKhata: updatedSettings.enableKhata !== undefined
              ? updatedSettings.enableKhata
              : (newSettings.enableKhata !== undefined ? newSettings.enableKhata : prevSettings.enableKhata),
            profitMargin: updatedSettings.profitMargin !== undefined
              ? updatedSettings.profitMargin
              : (newSettings.profitMargin !== undefined ? newSettings.profitMargin : prevSettings.profitMargin),
            operatingHours: updatedSettings.operatingHours || newSettings.operatingHours || prevSettings.operatingHours,
            logo: logoToSave || newSettings.logo || prevSettings.logo,
            upiId: updatedSettings.upiId !== undefined ? updatedSettings.upiId : (newSettings.upiId !== undefined ? newSettings.upiId : prevSettings.upiId),
            upiPayeeName: updatedSettings.upiPayeeName !== undefined ? updatedSettings.upiPayeeName : (newSettings.upiPayeeName !== undefined ? newSettings.upiPayeeName : prevSettings.upiPayeeName),
            enableDirectUpi: updatedSettings.enableDirectUpi !== undefined ? updatedSettings.enableDirectUpi : (newSettings.enableDirectUpi !== undefined ? newSettings.enableDirectUpi : prevSettings.enableDirectUpi),
          },
          name: updatedSettings.name || updatedSettings.restaurantName || prev?.name,
          logo: logoToSave || prev?.logo,
          address: updatedSettings.address || updatedSettings.storeAddress || prev?.address,
          phone: updatedSettings.phone || updatedSettings.primaryPhone || prev?.phone,
          email: updatedSettings.email || updatedSettings.publicEmail || prev?.email,
          gstNumber: updatedSettings.gstNumber || prev?.gstNumber,
        };
      });
    };

    const restaurantDisplayName = tenantInfo?.name || user?.restaurantName || tenantInfo?.restaurantName || user?.tenantName || user?.name || "ServiQ";
    const restaurantLogo = tenantInfo?.logo || tenantInfo?.settings?.logo || user?.restaurantLogo || user?.logo || tenantInfo?.logoUrl || localStorage.getItem('restaurant_logo') || null;
    const restaurantInitials = restaurantDisplayName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

    const ownerName = tenantInfo?.ownerName || user?.name || "Cafe Admin";
    const ownerAvatar = tenantInfo?.ownerImage || user?.avatar || user?.profileImage || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100";

    return (
      <div className={styles.adminLayout}>
        {/* Cinematic Intro-to-Dashboard Loading Transition */}
        {!cinematicLoaderCompleted && (
          <CinematicLoader
            isReady={isInitialDashboardReady}
            onComplete={() => setCinematicLoaderCompleted(true)}
          />
        )}

        <Toaster
          position="top-right"
          containerStyle={{ zIndex: 9999999 }}
          toastOptions={{
            style: {
              zIndex: 9999999,
              borderRadius: '10px',
              background: '#1e293b',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.86rem'
            },
            success: {
              duration: 3500,
              iconTheme: {
                primary: '#22c55e',
                secondary: '#ffffff'
              }
            },
            error: {
              duration: 4500,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#ffffff'
              }
            }
          }}
        />

        {/* 1. FIXED LEFT SIDEBAR - RENDERED FOR ADMIN & AUTHORIZED STAFF */}
        {(isAdmin || allowedTabs.length > 0) && (
          <aside className={`${styles.sidebar} ${sidebarCollapsed ? styles.sidebarCollapsed : ''}`}>
            {/* Brand Header inside Top of Sidebar */}
            {sidebarCollapsed ? (
              <div className={styles.sidebarHeaderCollapsed}>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(false)}
                  className={styles.sidebarHamburgerBtn}
                  title="Expand Sidebar"
                >
                  <MenuIcon size={18} />
                </button>
              </div>
            ) : (
              <div className={styles.sidebarHeader}>
                <div className={styles.brandTitleWrap} onClick={() => handleTabChange(allowedTabs[0]?.id || 'dashboard')}>
                  {restaurantLogo ? (
                    <img
                      src={restaurantLogo}
                      alt="Restaurant Logo"
                      className={styles.tenantLogoImg}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        const fb = e.target.parentElement?.querySelector(`.${styles.brandIconSquare}`);
                        if (fb) fb.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className={styles.brandIconSquare}
                    style={restaurantLogo ? { display: 'none' } : {}}
                  >
                    {restaurantInitials || 'DQ'}
                  </div>
                  <div className={styles.brandTextGroup}>
                    <span className={styles.brandTitle}>{restaurantDisplayName}</span>
                    <span className={styles.brandSub}>DINEVIQ OS</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  className={styles.collapseToggleBtn}
                  title="Collapse Sidebar"
                >
                  <ChevronLeft size={14} />
                </button>
              </div>
            )}

            {/* Sidebar Navigation Section */}
            <div className={styles.navSection}>

              {allowedTabs.some(t => t.id === 'dashboard') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'dashboard' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('dashboard')}
                  title="Dashboard"
                >
                  <LayoutDashboard size={18} /> {!sidebarCollapsed && <span>{t('nav.dashboard')}</span>}
                </button>
              )}
              {allowedTabs.some(t => t.id === 'pos') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'pos' ? styles.activeNavLink : ''}`}
                  onClick={() => {
                    setPosSelectedTable(null);
                    navigate('/admin/pos');
                  }}
                  title={hasTableSuite ? 'POS Terminal & Tables' : 'POS Terminal'}
                >
                  <IndianRupee size={18} /> {!sidebarCollapsed && <span>{t('nav.pos')}</span>}
                </button>
              )}
              {allowedTabs.some(t => t.id === 'kds') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'kds' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('kds')}
                  title="Live Orders & KDS"
                >
                  <ChefHat size={18} /> {!sidebarCollapsed && <span>{t('nav.kds')}</span>}
                  {!sidebarCollapsed && liveNewOrdersCount > 0 && <span className={styles.navPill}>{liveNewOrdersCount}</span>}
                </button>
              )}
              {allowedTabs.some(t => t.id === 'orders') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'orders' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('orders')}
                  title="All Orders Directory & Management"
                >
                  <ShoppingBag size={18} /> {!sidebarCollapsed && <span>{t('nav.orders')}</span>}
                </button>
              )}
              {allowedTabs.some(t => t.id === 'menu') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'menu' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('menu')}
                  title="Menu Management"
                >
                  <UtensilsCrossed size={18} /> {!sidebarCollapsed && <span>{t('nav.menu')}</span>}
                </button>
              )}
              {renderSidebarGroup(
                'inventory',
                'Inventory',
                Package,
                [
                  allowedTabs.some(t => t.id === 'inventory') && hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.INVENTORY) && {
                    id: 'inventory',
                    label: 'Inventory & BOM',
                    title: 'Inventory & BOM',
                    icon: Package,
                  },
                  allowedTabs.some(t => t.id === 'wastage') && hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.INVENTORY) && {
                    id: 'wastage',
                    label: 'Wastage & Loss',
                    title: 'Wastage & Loss',
                    icon: Trash2,
                  },
                  allowedTabs.some(t => t.id === 'vendor-khata') && {
                    id: 'vendor-khata',
                    label: 'Vendor Khata',
                    title: 'Vendor Khata',
                    icon: Truck,
                  },
                ].filter(Boolean)
              )}
              {allowedTabs.some(t => t.id === 'qrcodes') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'qrcodes' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('qrcodes')}
                  title="Table QR Codes"
                >
                  <QrCode size={18} /> {!sidebarCollapsed && <span>{t('nav.qrcodes')}</span>}
                </button>
              )}
              {renderSidebarGroup(
                'customers',
                'Customers',
                Users,
                [
                  allowedTabs.some(t => t.id === 'crm') && {
                    id: 'crm',
                    label: t('nav.crm'),
                    title: 'Customer Management & CRM',
                    icon: Users,
                  },
                  allowedTabs.some(t => t.id === 'khata') && {
                    id: 'khata',
                    label: t('nav.khata'),
                    title: 'Customer Khata (Udhari)',
                    icon: BookOpen,
                  },
                ].filter(Boolean)
              )}
              {allowedTabs.some(t => t.id === 'staff') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'staff' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('staff')}
                  title="Staff & Role Management"
                >
                  <Users size={18} /> {!sidebarCollapsed && <span>{t('nav.staff')}</span>}
                </button>
              )}
              {renderSidebarGroup(
                'reports',
                'Reports',
                BarChart3,
                [
                  allowedTabs.some(t => t.id === 'reports') && {
                    id: 'reports',
                    label: t('nav.reports'),
                    title: 'Reports & Analytics',
                    icon: BarChart3,
                  },
                  allowedTabs.some(t => t.id === 'sales-summary') && {
                    id: 'sales-summary',
                    label: t('nav.salesSummary'),
                    title: 'Item Summary',
                    icon: TrendingUp,
                  },
                ].filter(Boolean)
              )}
              {allowedTabs.some(t => t.id === 'settings') && (
                <button
                  className={`${styles.navLink} ${activeTab === 'settings' ? styles.activeNavLink : ''}`}
                  onClick={() => handleTabChange('settings')}
                  title="Settings"
                >
                  <Settings size={18} /> {!sidebarCollapsed && <span>{t('nav.settings')}</span>}
                </button>
              )}
            </div>

            {/* Sidebar Footer - Matching Image 1 (Sign Out & AI Bot Avatar) */}
            <div className={styles.sidebarFooter}>
              <button
                type="button"
                className={`${styles.logoutBtn} ${sidebarCollapsed ? styles.logoutBtnCollapsed : ''}`}
                onClick={() => setShowLogoutModal(true)}
                title="Sign Out"
              >
                <LogOut size={16} /> {!sidebarCollapsed && <span>{t('header.signOut')}</span>}
              </button>
              {!sidebarCollapsed && hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.AI_COPILOT) && (
                <div
                  className={styles.khushiAvatarWrap}
                  onClick={() => setIsKhushiOpen(prev => !prev)}
                  title="DineviQ AI Assistant"
                  style={{
                    cursor: 'pointer',
                    position: 'relative'
                  }}
                >
                  <img
                    src={KHUSHI_AVATAR_URL}
                    alt="DineviQ AI Assistant"
                    className={styles.khushiSidebarImg}
                  />
                  <span className={styles.khushiOnlineDot} />
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 2. RIGHT CONTENT WRAPPER (TOP BAR + MAIN CONTENT BODY) */}
        <div className={`${styles.contentWrapper} ${!isAdmin && allowedTabs.length === 0 ? styles.contentWrapperFull : ''}`}>
          {/* TOP GLOBAL BAR */}
          <header className={styles.topGlobalBar}>
            {!isAdmin && allowedTabs.length === 0 ? (
              <div className={styles.staffNavbarLeft}>
                <div
                  className={styles.staffBrandWrap}
                  onClick={() => allowedTabs.length > 0 && handleTabChange(allowedTabs[0].id)}
                >
                  {restaurantLogo ? (
                    <img
                      src={restaurantLogo}
                      alt="Restaurant Logo"
                      className={styles.tenantLogoImg}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className={styles.brandIconSquare}>
                      {restaurantInitials || 'SQ'}
                    </div>
                  )}
                  <div className={styles.brandTextGroup}>
                    <span className={styles.brandTitle}>{restaurantDisplayName}</span>
                    <span className={styles.brandSub}>DINEVIQ OS</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.topSearchWrapper} ref={searchDropdownRef}>
                <Search size={15} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder={t('header.search')}
                  className={styles.topSearchInput}
                  value={headerSearchQuery}
                  onFocus={() => setIsHeaderSearchOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHeaderSearchQuery(val);
                    setIsHeaderSearchOpen(true);
                    if (activeTab === 'menu') {
                      setMenuSearchQuery(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsHeaderSearchOpen(false);
                      e.target.blur();
                    } else if (e.key === 'Enter') {
                      if (searchResults.pages.length > 0) {
                        const topPage = searchResults.pages[0];
                        handleTabChange(topPage.id);
                        setIsHeaderSearchOpen(false);
                      } else if (searchResults.dishes.length > 0) {
                        const topDish = searchResults.dishes[0];
                        setMenuSearchQuery(topDish.name);
                        handleTabChange('menu');
                        setIsHeaderSearchOpen(false);
                      }
                    }
                  }}
                />
                {headerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderSearchQuery('');
                      if (activeTab === 'menu') setMenuSearchQuery('');
                    }}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '2px', display: 'flex', alignItems: 'center' }}
                    title="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}

                {/* Omnisearch Auto-Suggest Dropdown */}
                {isHeaderSearchOpen && (
                  <div className={styles.searchDropdownMenu}>
                    {searchResults.pages.length > 0 && (
                      <div className={styles.searchDropSection}>
                        <div className={styles.searchDropSectionTitle}>
                          <span>NAVIGATE TO MODULE</span>
                          <span className={styles.searchDropSectionCount}>{searchResults.pages.length} matches</span>
                        </div>
                        <div className={styles.searchDropList}>
                          {searchResults.pages.map((mod) => {
                            const IconComp = mod.icon;
                            const isCurrent = activeTab === mod.id;
                            return (
                              <button
                                key={mod.id}
                                type="button"
                                className={`${styles.searchDropItem} ${isCurrent ? styles.searchDropItemCurrent : ''}`}
                                onClick={() => {
                                  handleTabChange(mod.id);
                                  setIsHeaderSearchOpen(false);
                                }}
                              >
                                <div className={styles.searchDropIconWrap}>
                                  <IconComp size={15} />
                                </div>
                                <div className={styles.searchDropContent}>
                                  <div className={styles.searchDropHeadRow}>
                                    <span className={styles.searchDropLabel}>{mod.label}</span>
                                    {isCurrent && <span className={styles.searchDropActiveBadge}>Current</span>}
                                  </div>
                                  <span className={styles.searchDropDesc}>{mod.desc}</span>
                                </div>
                                <div className={styles.searchDropAction}>
                                  <span className={styles.searchDropKeyHint}>Go</span>
                                  <ArrowRight size={13} />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {searchResults.dishes.length > 0 && (
                      <div className={styles.searchDropSection}>
                        <div className={styles.searchDropSectionTitle}>
                          <span>MATCHED DISHES IN MENU</span>
                          <span className={styles.searchDropSectionCount}>{searchResults.dishes.length} dishes</span>
                        </div>
                        <div className={styles.searchDropList}>
                          {searchResults.dishes.map((dish) => (
                            <button
                              key={dish._id || dish.id || dish.name}
                              type="button"
                              className={styles.searchDropItem}
                              onClick={() => {
                                setMenuSearchQuery(dish.name);
                                handleTabChange('menu');
                                setIsHeaderSearchOpen(false);
                              }}
                            >
                              <div className={`${styles.searchDropIconWrap} ${styles.dishIconWrap}`}>
                                <UtensilsCrossed size={14} />
                              </div>
                              <div className={styles.searchDropContent}>
                                <div className={styles.searchDropHeadRow}>
                                  <span className={styles.searchDropLabel}>{dish.name}</span>
                                  <span className={styles.searchDropPrice}>₹{dish.price || 0}</span>
                                </div>
                                <span className={styles.searchDropDesc}>Category: {dish.category || 'General'}</span>
                              </div>
                              <div className={styles.searchDropAction}>
                                <span className={styles.searchDropKeyHint}>View Dish</span>
                                <ArrowRight size={13} />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {searchResults.pages.length === 0 && searchResults.dishes.length === 0 && (
                      <div className={styles.searchDropEmpty}>
                        <Search size={20} color="#94a3b8" />
                        <p>No matching screens or dishes found for <strong>"{headerSearchQuery}"</strong></p>
                        <span>Try searching for "menu", "pos", "kds", "reports", "staff", or "khata"</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Staff Navigation Tabs in Navbar */}
            {!isAdmin && allowedTabs.length > 0 && (
              <nav className={styles.staffNavbarTabs}>
                {allowedTabs.map((t) => {
                  const IconComponent = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        if (t.id === 'pos') setPosSelectedTable(null);
                        handleTabChange(t.id);
                      }}
                      className={`${styles.staffNavTabBtn} ${isActive ? styles.staffNavTabBtnActive : ''}`}
                      title={t.label}
                    >
                      <IconComponent size={15} />
                      <span>{t.label}</span>
                      {t.badge && liveNewOrdersCount > 0 && (
                        <span className={styles.staffTabBadge}>{liveNewOrdersCount}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right User Actions (User Pill, Notifications, Support, Sign Out, Hamburger) */}
            <div className={styles.topBarRight}>

              {/* Logged in User Identity Badge */}
              <div className={styles.userProfilePill} title={`Signed in as ${userEmail} (${userRoleLabel})`}>
                <div className={styles.userAvatarCircle}>
                  {userInitials}
                </div>
                <div className={styles.userMetaText}>
                  <span className={styles.userEmailText}>{userEmail}</span>
                  <span className={`${styles.userRoleBadge} ${isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeStaff}`}>
                    {userRoleLabel}
                  </span>
                </div>
              </div>

              <div style={{ position: 'relative' }} ref={soundPopoverRef}>
                <button
                  type="button"
                  className={styles.iconCircleBtn}
                  title={audioSettings.muted ? "Sound: Muted (Click to adjust)" : `Sound: Level ${audioSettings.volume}/10 (${audioSettings.tone})`}
                  onClick={() => setShowSoundPopover(prev => !prev)}
                  style={{
                    position: 'relative',
                    color: audioSettings.muted ? '#94a3b8' : '#4f46e5',
                    background: audioSettings.muted ? '#f8fafc' : '#eef2ff',
                    border: audioSettings.muted ? '1px solid #e2e8f0' : '1px solid #c7d2fe',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {audioSettings.muted ? (
                    <VolumeX size={18} />
                  ) : audioSettings.volume <= 5 ? (
                    <Volume1 size={18} />
                  ) : (
                    <Volume2 size={18} />
                  )}
                </button>

                {/* Floating Quick Sound Popover */}
                {showSoundPopover && (
                  <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: '280px',
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.15), 0 8px 10px -6px rgba(15, 23, 42, 0.1)',
                    padding: '14px 16px',
                    zIndex: 9999,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}>
                    {/* Popover Header with Mute/Unmute Toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {audioSettings.muted ? <VolumeX size={17} color="#ef4444" /> : <Volume2 size={17} color="#4f46e5" />}
                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                          Order Sound
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleMute}
                        style={{
                          padding: '3px 10px',
                          borderRadius: '100px',
                          border: audioSettings.muted ? '1px solid #fecaca' : '1px solid #bbf7d0',
                          background: audioSettings.muted ? '#fef2f2' : '#f0fdf4',
                          color: audioSettings.muted ? '#dc2626' : '#16a34a',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        {audioSettings.muted ? 'Muted' : 'Active'}
                      </button>
                    </div>

                    {/* Volume Slider (0 to 10) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569' }}>
                          Volume
                        </span>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: audioSettings.volume === 0 ? '#dc2626' : '#4f46e5' }}>
                          {audioSettings.volume === 0 ? '0 (Mute)' : `${audioSettings.volume} / 10`}
                        </span>
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="10"
                        step="1"
                        value={audioSettings.muted ? 0 : audioSettings.volume}
                        onChange={(e) => handleVolumeChange(Number(e.target.value))}
                        style={{
                          width: '100%',
                          accentColor: '#4f46e5',
                          cursor: 'pointer'
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8', fontWeight: 600 }}>
                        <span>0 (Mute)</span>
                        <span>5 (Medium)</span>
                        <span>10 (Loud)</span>
                      </div>
                    </div>

                    {/* Tone Variations (3 to 4 tunes) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569' }}>
                        Notification Tone
                      </span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                        {TONE_OPTIONS.map(tone => {
                          const isSelected = audioSettings.tone === tone.id;
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => handleToneSelect(tone.id)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: '8px',
                                border: isSelected ? '1.5px solid #4f46e5' : '1px solid #e2e8f0',
                                background: isSelected ? '#eef2ff' : '#f8fafc',
                                color: isSelected ? '#4338ca' : '#334155',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                textAlign: 'left'
                              }}
                            >
                              <span>{tone.label.split(' ')[0]}</span>
                              <Play size={10} color={isSelected ? '#4f46e5' : '#94a3b8'} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer link to Settings */}
                    <div style={{
                      borderTop: '1px solid #f1f5f9',
                      paddingTop: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <button
                        type="button"
                        onClick={() => previewTone(audioSettings.tone, audioSettings.volume)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#4f46e5',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: 0
                        }}
                      >
                        <Volume2 size={12} /> Test Sound
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSoundPopover(false);
                          handleTabChange('settings');
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#64748b',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        All Settings ⚙️
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                className={styles.iconCircleBtn}
                title="Notifications & Service Requests"
                onClick={handleOpenNotifications}
                style={{ position: 'relative' }}
              >
                <Bell size={18} />
                {(unreadNotifsCount > 0 || pendingServiceRequests.length > 0) && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    background: pendingServiceRequests.length > 0 ? '#ea580c' : '#ef4444',
                    color: '#ffffff',
                    fontSize: '10px',
                    fontWeight: 700,
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: pendingServiceRequests.length > 0 ? '0 0 8px rgba(234, 88, 12, 0.7)' : '0 2px 6px rgba(239, 68, 68, 0.4)'
                  }}>
                    {(unreadNotifsCount + pendingServiceRequests.length) > 9 ? '9+' : (unreadNotifsCount + pendingServiceRequests.length)}
                  </span>
                )}
              </button>
              <button
                type="button"
                className={styles.supportBtn}
                onClick={() => setShowSupportModal(true)}
                title="Help & Support Ticket Desk"
              >
                <HelpCircle size={16} /> <span>{t('header.support')}</span>
              </button>

              {!isStandalone && (
                <button
                  type="button"
                  className={styles.topDownloadIconBtn}
                  onClick={promptInstall}
                  title={isInstalled ? "App is Downloaded & Installed" : "Download App"}
                  style={isInstalled ? { borderColor: '#86efac', background: '#f0fdf4', color: '#15803d' } : {}}
                >
                  {isInstalled ? <CheckCircle2 size={16} style={{ color: '#16a34a' }} /> : <Download size={16} />}
                </button>
              )}

              {!isAdmin && (
                <button
                  type="button"
                  className={styles.staffSignOutBtn}
                  onClick={() => setShowLogoutModal(true)}
                  title="Sign Out"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              )}

              {/* Hamburger Toggle Button for Collapsing UI / Responsive View */}
              <button
                type="button"
                className={styles.hamburgerBtn}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                title="Toggle Menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <MenuIcon size={20} />}
              </button>
            </div>
          </header>

          {/* Mobile / Collapsed UI Hamburger Drawer Overlay */}
          {mobileMenuOpen && (
            <div className={styles.mobileNavOverlay} onClick={() => setMobileMenuOpen(false)}>
              <div className={styles.mobileNavDrawer} onClick={(e) => e.stopPropagation()}>
                <div className={styles.mobileNavHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {restaurantLogo ? (
                      <img src={restaurantLogo} alt="Logo" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }} />
                    ) : (
                      <div className={styles.brandIconSquare} style={{ width: 28, height: 28, fontSize: '0.75rem' }}>
                        {restaurantInitials || 'DQ'}
                      </div>
                    )}
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600, color: '#0f172a' }}>{restaurantDisplayName}</h4>
                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>DINEVIQ OS Menu</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className={styles.mobileNavBody}>
                  {/* PWA Download Button in Drawer */}
                  {!isStandalone && (
                    <button
                      type="button"
                      className={`${styles.mobileNavTabBtn} ${isInstalled ? styles.pwaNavbarBtnInstalled : ''}`}
                      onClick={() => {
                        promptInstall();
                        setMobileMenuOpen(false);
                      }}
                      style={{ background: isInstalled ? '#f0fdf4' : '#eff6ff', borderColor: isInstalled ? '#86efac' : '#bfdbfe', color: isInstalled ? '#15803d' : '#1d4ed8', fontWeight: 700 }}
                    >
                      {isInstalled ? <CheckCircle2 size={18} color="#16a34a" /> : <Download size={18} />}
                      <span>{isInstalled ? 'SERVIQ App Downloaded' : 'Download Application (PWA)'}</span>
                    </button>
                  )}

                  {/* Navigation Tabs */}
                  {allowedTabs.map((t) => {
                    const IconComp = t.icon;
                    const isActive = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (t.id === 'pos') setPosSelectedTable(null);
                          handleTabChange(t.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`${styles.mobileNavTabBtn} ${isActive ? styles.mobileNavTabBtnActive : ''}`}
                      >
                        <IconComp size={18} />
                        <span style={{ flex: 1 }}>{t.label}</span>
                        {t.badge && liveNewOrdersCount > 0 && (
                          <span className={styles.staffTabBadge}>{liveNewOrdersCount}</span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    className={styles.mobileNavTabBtn}
                    onClick={() => {
                      setIsKhushiOpen(true);
                      setMobileMenuOpen(false);
                    }}
                    style={{ background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', borderColor: '#c4b5fd', color: '#6d28d9', fontWeight: 700 }}
                  >
                    <Sparkles size={18} color="#7c3aed" />
                    <span>DineviQ AI Bot</span>
                  </button>

                  <div style={{ height: '1px', background: '#f1f5f9', margin: '8px 0' }} />

                  <button
                    type="button"
                    className={styles.mobileNavTabBtn}
                    onClick={() => {
                      setShowSupportModal(true);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <HelpCircle size={18} />
                    <span>Help & Support Desk</span>
                  </button>

                  <button
                    type="button"
                    className={styles.mobileNavTabBtn}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    style={{ color: '#ef4444', borderColor: '#fee2e2', background: '#fef2f2' }}
                  >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MAIN BODY AREA */}
          <main
            className={`${styles.mainContent} ${(activeTab === 'pos' || activeTab === 'kds' || activeTab === 'orders' || activeTab === 'crm') ? styles.mainContentFitScreen : ''}`}
            style={(activeTab === 'inventory' || activeTab === 'vendor-khata' || activeTab === 'wastage') ? { padding: '0.65rem 0.9rem' } : undefined}
          >
            {isSubscriptionBlocked ? (
              <div className={styles.accessRestrictedWrap} style={{ background: '#fef2f2' }}>
                <div className={styles.accessRestrictedCard} style={{ borderColor: '#fca5a5', maxWidth: '520px', padding: '2.5rem 2rem' }}>
                  <div className={styles.accessRestrictedIcon} style={{ background: '#fee2e2', color: '#dc2626' }}>
                    <AlertTriangle size={36} />
                  </div>
                  <h3 style={{ color: '#991b1b', fontSize: '1.25rem', fontWeight: 800 }}>Account Deactivated</h3>
                  <p style={{ color: '#7f1d1d', fontSize: '0.85rem', lineHeight: '1.5' }}>
                    Your cafe subscription plan is currently <strong>deactivated</strong> or <strong>expired</strong>. Access to POS, Live Orders, Kitchen KDS, and Menu has been suspended.
                  </p>
                  <div style={{ background: '#ffffff', borderRadius: '10px', padding: '12px 16px', border: '1px solid #fecaca', margin: '1rem 0', textAlign: 'left', fontSize: '0.8rem', color: '#334155' }}>
                    <p style={{ margin: '0 0 6px 0', fontWeight: 700, color: '#0f172a' }}>How to restore access:</p>
                    <p style={{ margin: '0 0 4px 0' }}>• Contact SuperAdmin to renew or activate your subscription plan.</p>
                    <p style={{ margin: 0 }}>• Support Email: <strong>deepak@gmail.com</strong></p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button
                      type="button"
                      className={styles.goToPermittedBtn}
                      onClick={() => setShowSupportModal(true)}
                      style={{ background: '#dc2626', borderColor: '#b91c1c' }}
                    >
                      Contact Support
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLogoutModal(true)}
                      style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : !hasAccessToCurrentTab ? (
              <div className={styles.accessRestrictedWrap}>
                <div className={styles.accessRestrictedCard}>
                  <div className={styles.accessRestrictedIcon}>
                    <ShieldCheck size={32} />
                  </div>
                  <h3>Access Restricted</h3>
                  <p>
                    This module is not included in your current subscription plan.
                  </p>
                  {allowedTabs.length > 0 && (
                    <button
                      type="button"
                      className={styles.goToPermittedBtn}
                      onClick={() => handleTabChange(allowedTabs[0].id)}
                    >
                      Go to {allowedTabs[0].label}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <AnimatePresence mode="wait">

                {/* ========================================================= */}
                {/* 1. ULTRA-MODERN LUXURY DASHBOARD VIEW                     */}
                {/* ========================================================= */}
                {activeTab === 'dashboard' && (
                  <motion.div
                    key="dashboard"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className={styles.dashboardView}
                  >
                    {/* PWA Quick Install Banner - only shown when not standalone and not installed */}
                    {/* {!isStandalone && !isInstalled && showPwaBanner && (
                  <div className={styles.pwaBannerCard}>
                    <div className={styles.pwaBannerLeft}>
                      <div className={styles.pwaBannerIcon}>
                        <Smartphone size={22} />
                      </div>
                      <div className={styles.pwaBannerText}>
                        <h4>Install SERVIQ Admin for Desktop & Mobile</h4>
                        <p>Run full-screen with offline POS billing, fast thermal receipt printing & zero-latency launch.</p>
                      </div>
                    </div>
                    <div className={styles.pwaBannerActions}>
                      <button
                        type="button"
                        className={styles.pwaBannerInstallBtn}
                        onClick={promptInstall}
                      >
                        <Download size={14} /> <span>Install App</span>
                      </button>
                      <button
                        type="button"
                        className={styles.pwaBannerDismissBtn}
                        onClick={() => setShowPwaBanner(false)}
                        title="Dismiss banner"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )} */}

                    {/* 1. CONTROL BAR: DATE FILTER PILLS */}
                    <div className={styles.dashControlBar}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>{isHindi ? 'व्यापार प्रदर्शन का अवलोकन' : 'Performance Overview'}</h3>
                          {isFilterLoading && (
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              background: '#eef2ff',
                              color: '#4f46e5',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 500
                            }}>
                              <RefreshCw size={11} className={styles.spinIcon} /> Updating...
                            </div>
                          )}
                        </div>
                        <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '2px 0 0 0' }}>
                          {isHindi ? (
                            dateRange === 'today' ? 'आज के मुख्य व्यावसायिक आंकड़े' :
                              dateRange === 'this_week' ? 'इस सप्ताह के व्यावसायिक आंकड़े' :
                                dateRange === 'this_month' ? 'इस महीने के व्यावसायिक आंकड़े' :
                                  dateRange === 'all' ? 'कुल समय के व्यावसायिक आंकड़े' :
                                    appliedCustomStartDate && appliedCustomEndDate
                                      ? `कस्टम अवधि आंकड़े (${appliedCustomStartDate} से ${appliedCustomEndDate})`
                                      : 'कस्टम अवधि आंकड़े (तिथियां चुनें और फ़िल्टर लागू करें)'
                          ) : (
                            dateRange === 'custom'
                              ? appliedCustomStartDate && appliedCustomEndDate
                                ? `Showing metrics for custom (${appliedCustomStartDate} to ${appliedCustomEndDate})`
                                : 'Showing metrics for custom (Select dates & click Apply Filter)'
                              : dateRange === 'all'
                                ? 'Showing metrics for all time'
                                : `Showing metrics for ${dateRange.replace('_', ' ')}`
                          )}
                        </p>
                      </div>

                      <div className={styles.datePillsWrap}>
                        {[
                          { id: 'today', label: isHindi ? 'आज' : 'Today' },
                          { id: 'this_week', label: isHindi ? 'इस सप्ताह' : 'This Week' },
                          { id: 'this_month', label: isHindi ? 'इस महीने' : 'This Month' },
                          { id: 'all', label: isHindi ? 'कुल समय' : 'All Time' },
                          { id: 'custom', label: isHindi ? 'कस्टम' : 'Custom' }
                        ].map(r => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              if (dateRange !== r.id) {
                                setDateRange(r.id);
                                if (r.id !== 'custom') {
                                  setAppliedCustomStartDate('');
                                  setAppliedCustomEndDate('');
                                }
                              }
                            }}
                            className={`${styles.datePillBtn} ${dateRange === r.id ? styles.datePillBtnActive : ''}`}
                          >
                            {dateRange === r.id && isFilterLoading && (
                              <RefreshCw size={11} className={styles.spinIcon} />
                            )}
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Date Range Picker */}
                    {dateRange === 'custom' && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: '10px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}
                      >
                        <Calendar size={16} color="#64748b" />
                        <span style={{ fontSize: '12px', fontWeight: 500, color: '#475569' }}>From:</span>
                        <input
                          type="date"
                          max={todayStr}
                          value={customStartDate}
                          onChange={(e) => handleCustomStartDateChange(e.target.value)}
                          style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                        />
                        <span style={{ fontSize: '12px', fontWeight: 500, color: '#475569' }}>To:</span>
                        <input
                          type="date"
                          min={customStartDate || undefined}
                          max={todayStr}
                          value={customEndDate}
                          onChange={(e) => handleCustomEndDateChange(e.target.value)}
                          style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none' }}
                        />
                        <button
                          type="button"
                          disabled={isFilterLoading}
                          onClick={() => {
                            if (!customStartDate || !customEndDate) {
                              toast.error('Please select both From and To dates');
                              return;
                            }
                            if (customStartDate > customEndDate) {
                              toast.error('From date cannot be after To date');
                              return;
                            }
                            setAppliedCustomStartDate(customStartDate);
                            setAppliedCustomEndDate(customEndDate);
                            fetchDashboardOrders('custom', customStartDate, customEndDate);
                          }}
                          style={{
                            padding: '6px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#4f46e5',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 500,
                            cursor: isFilterLoading ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          {isFilterLoading ? <RefreshCw size={12} className={styles.spinIcon} /> : null}
                          <span>{isFilterLoading ? 'Applying...' : 'Apply Filter'}</span>
                        </button>
                      </motion.div>
                    )}

                    {/* 5-DAY EXPIRY & DEACTIVATION ALERT BANNER */}
                    {(() => {
                      const sub = tenantInfo?.subscription;
                      if (!sub) return null;
                      const now = new Date();
                      const endDate = sub.endDate ? new Date(sub.endDate) : null;
                      const daysLeft = endDate ? Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)) : null;
                      const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 5 && sub.isActive;
                      const isExpired = endDate && endDate < now;
                      const hasQueuedPlan = Array.isArray(tenantInfo?.subscriptionQueue) && tenantInfo.subscriptionQueue.length > 0;

                      if (!sub.isActive || isExpired || isExpiringSoon) {
                        return (
                          <div style={{ background: isExpired || !sub.isActive ? '#fef2f2' : '#fffbeb', border: `1px solid ${isExpired || !sub.isActive ? '#fecaca' : '#fcd34d'}`, padding: '12px 18px', borderRadius: '12px', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 12, color: isExpired || !sub.isActive ? '#b91c1c' : '#92400e', fontSize: '13px', fontWeight: 500, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                            <AlertTriangle size={20} color={isExpired || !sub.isActive ? '#dc2626' : '#d97706'} style={{ flexShrink: 0 }} />
                            <div style={{ flex: 1, lineHeight: 1.45 }}>
                              {!sub.isActive || isExpired ? (
                                <span>
                                  <strong>Subscription Warning:</strong> Your cafe subscription plan is currently <strong>{!sub.isActive ? 'deactivated' : 'expired'}</strong>. Access to new orders and features may be suspended. Please contact SuperAdmin to renew your plan.
                                </span>
                              ) : (
                                <span>
                                  <strong>Subscription Renewal Notice:</strong> Your plan will expire in <strong>{daysLeft} day(s)</strong> (on {endDate ? endDate.toLocaleDateString('en-IN') : ''}).
                                  {hasQueuedPlan ? (
                                    <span style={{ display: 'block', marginTop: 2, color: '#15803d', fontWeight: 600 }}>
                                      ✓ A renewed plan is already queued and will automatically activate on {endDate ? endDate.toLocaleDateString('en-IN') : ''}.
                                    </span>
                                  ) : (
                                    <span style={{ display: 'block', marginTop: 2 }}>
                                      Please complete the renewal payment or contact SuperAdmin support to prevent any operational downtime.
                                    </span>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}

                    {/* Stock Health Card (Owner Stockout & Low-Stock Visibility) */}
                    {inventorySummary && (inventorySummary.outOfStockCount > 0 || inventorySummary.lowStockCount > 0) && (
                      <div
                        onClick={() => handleTabChange('inventory')}
                        style={{
                          background: inventorySummary.outOfStockCount > 0 ? '#fef2f2' : '#fffbeb',
                          border: `1px solid ${inventorySummary.outOfStockCount > 0 ? '#fecaca' : '#fde68a'}`,
                          borderRadius: '12px',
                          padding: '10px 16px',
                          marginBottom: '1rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          <Package size={17} color={inventorySummary.outOfStockCount > 0 ? '#dc2626' : '#d97706'} />
                          <span>
                            Stock Health: <span style={{ color: '#dc2626' }}>{inventorySummary.outOfStockCount} Out of Stock</span> • <span style={{ color: '#b45309' }}>{inventorySummary.lowStockCount} Running Low</span>
                          </span>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#2563eb' }}>Open Inventory Hub →</span>
                      </div>
                    )}

                    {/* 5. 4 LUXURY DYNAMIC KPI METRIC CARDS */}
                    <div className={styles.kpiGridModern}>
                      {/* Card 1: Gross Revenue */}
                      {activeKpiModal === 'gross' ? (
                        <div
                          className={`${styles.kpiCardModern} ${styles.kpiCardEmerald}`}
                          style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
                          aria-hidden="true"
                        />
                      ) : (
                        <motion.div
                          layoutId="kpi-card-gross"
                          className={`${styles.kpiCardModern} ${styles.kpiCardEmerald}`}
                          onClick={() => setActiveKpiModal('gross')}
                          style={{
                            cursor: 'pointer',
                            pointerEvents: activeKpiModal ? 'none' : 'auto'
                          }}
                          title="Click to view detailed Gross Revenue audit breakdown"
                        >
                          <div className={styles.kpiTopRow}>
                            <div className={`${styles.kpiIconBox} ${styles.kpiIconEmerald}`}>
                              <IndianRupee size={16} />
                            </div>
                            <span className={`${styles.kpiPillBadge} ${metrics.grossSales > 0 ? styles.kpiPillPositive : styles.kpiPillNeutral}`}>
                              {metrics.grossSales > 0 ? (
                                <>
                                  <ArrowUpRight size={13} /> {isHindi ? 'सक्रिय' : 'Active'}
                                </>
                              ) : (
                                isHindi ? '● लाइव बिक्री' : '● Live Sales'
                              )}
                            </span>
                          </div>
                          <div className={styles.kpiTitleGroup}>
                            <span className={styles.kpiCardTag}>{isHindi ? 'सकल राजस्व' : 'Gross Revenue'}</span>
                            <div className={styles.kpiBigNum} title={`Exact: ₹${Math.round(metrics.grossSales || 0).toLocaleString('en-IN')}`}>
                              {isFilterLoading ? (
                                <ShimmerBlock width="110px" height="28px" borderRadius="6px" />
                              ) : (
                                formatIndianCurrency(metrics.grossSales, { compact: true })
                              )}
                            </div>
                          </div>
                          <div className={styles.kpiFooterMeta}>
                            <span>
                              {isFilterLoading
                                ? (isHindi ? 'ऑर्डर्स रीफ़्रेश हो रहे हैं...' : 'Refreshing orders...')
                                : metrics.completedOrders.length > 0
                                  ? `${metrics.completedOrders.length} ${isHindi ? 'पूर्ण चुकता ऑर्डर' : 'settled orders'}${metrics.activeOrders.length > 0 ? ` • ${metrics.activeOrders.length} ${hasTableSuite ? (isHindi ? 'किचन में' : 'in kitchen') : (isHindi ? 'सक्रिय' : 'active')}` : ''}`
                                  : metrics.activeOrders.length > 0
                                    ? `${metrics.activeOrders.length} ${hasTableSuite ? (isHindi ? 'किचन में (गैर-चुकता)' : 'in kitchen queue (unpaid)') : (isHindi ? 'सक्रिय (गैर-चुकता)' : 'active (unpaid)')}`
                                    : `0 ${isHindi ? 'पूर्ण चुकता ऑर्डर' : 'settled orders'}`}
                            </span>
                            {isFilterLoading ? (
                              <ShimmerBlock width="22px" height="22px" borderRadius="50%" />
                            ) : metrics.grossSales > 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#ecfdf5',
                                color: '#059669',
                                border: '1px solid #a7f3d0'
                              }} title="Positive Trend">
                                <TrendingUp size={13} strokeWidth={2.5} />
                              </div>
                            ) : metrics.grossSales < 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca'
                              }} title="Negative Trend">
                                <TrendingDown size={13} strokeWidth={2.5} />
                              </div>
                            ) : (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #e2e8f0'
                              }} title="Neutral / Live Telemetry">
                                <Activity size={13} strokeWidth={2.2} />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}

                      {/* Card 2: Net Sales (Excl. Tax) */}
                      {activeKpiModal === 'net' ? (
                        <div
                          className={`${styles.kpiCardModern} ${styles.kpiCardIndigo}`}
                          style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
                          aria-hidden="true"
                        />
                      ) : (
                        <motion.div
                          layoutId="kpi-card-net"
                          className={`${styles.kpiCardModern} ${styles.kpiCardIndigo}`}
                          onClick={() => setActiveKpiModal('net')}
                          style={{
                            cursor: 'pointer',
                            pointerEvents: activeKpiModal ? 'none' : 'auto'
                          }}
                          title="Click to view detailed Net Sales audit breakdown"
                        >
                          <div className={styles.kpiTopRow}>
                            <div className={`${styles.kpiIconBox} ${styles.kpiIconIndigo}`}>
                              <TrendingUp size={16} />
                            </div>
                            <span className={`${styles.kpiPillBadge} ${styles.kpiPillPositive}`}>
                              {isHindi ? 'बिना GST व टैक्स' : 'Excl. GST & Taxes'}
                            </span>
                          </div>
                          <div className={styles.kpiTitleGroup}>
                            <span className={styles.kpiCardTag}>{isHindi ? 'शुद्ध बिक्री (बिना टैक्स)' : 'Net Sales (Excl. Tax)'}</span>
                            <div className={styles.kpiBigNum} title={`Exact: ₹${Math.round(metrics.netSales || 0).toLocaleString('en-IN')}`}>
                              {isFilterLoading ? (
                                <ShimmerBlock width="110px" height="28px" borderRadius="6px" />
                              ) : (
                                formatIndianCurrency(metrics.netSales, { compact: true })
                              )}
                            </div>
                          </div>
                          <div className={styles.kpiFooterMeta}>
                            <span>
                              {isFilterLoading
                                ? (isHindi ? 'गणना जारी...' : 'Recalculating...')
                                : metrics.completedOrders.length > 0
                                  ? (isHindi ? `${metrics.completedOrders?.length || 0} चुकता बिलों से • ₹${Math.max(0, Math.round(metrics.grossSales - metrics.netSales)).toLocaleString('en-IN')} टैक्स` : `From ${metrics.completedOrders?.length || 0} Settled Bills • ₹${Math.max(0, Math.round(metrics.grossSales - metrics.netSales)).toLocaleString('en-IN')} Tax`)
                                  : metrics.activePipelineSales > 0
                                    ? (hasTableSuite
                                      ? (isHindi ? `${metrics.activeOrders.length} सक्रिय ऑर्डर किचन में (बिलिंग बाकी)` : `${metrics.activeOrders.length} active orders in kitchen queue`)
                                      : (isHindi ? `${metrics.activeOrders.length} सक्रिय ऑर्डर (बिलिंग बाकी)` : `${metrics.activeOrders.length} active orders (unpaid)`))
                                    : (isHindi ? '0 चुकता बिल • ₹0 टैक्स' : 'From 0 Settled Bills • ₹0 Tax')}
                            </span>
                            {isFilterLoading ? (
                              <ShimmerBlock width="22px" height="22px" borderRadius="50%" />
                            ) : metrics.netSales > 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#eef2ff',
                                color: '#4f46e5',
                                border: '1px solid #c7d2fe'
                              }} title="Positive Net Sales">
                                <TrendingUp size={13} strokeWidth={2.5} />
                              </div>
                            ) : (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #e2e8f0'
                              }} title="Neutral / Live Telemetry">
                                <Activity size={13} strokeWidth={2.2} />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}

                      {/* Card 3: Average Bill Value */}
                      {activeKpiModal === 'aov' ? (
                        <div
                          className={`${styles.kpiCardModern} ${styles.kpiCardAmber}`}
                          style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
                          aria-hidden="true"
                        />
                      ) : (
                        <motion.div
                          layoutId="kpi-card-aov"
                          className={`${styles.kpiCardModern} ${styles.kpiCardAmber}`}
                          onClick={() => setActiveKpiModal('aov')}
                          style={{
                            cursor: 'pointer',
                            pointerEvents: activeKpiModal ? 'none' : 'auto'
                          }}
                          title="Click to view detailed Average Bill Value breakdown"
                        >
                          <div className={styles.kpiTopRow}>
                            <div className={`${styles.kpiIconBox} ${styles.kpiIconAmber}`}>
                              <Receipt size={16} />
                            </div>
                            <span className={`${styles.kpiPillBadge} ${styles.kpiPillNeutral}`}>
                              {metrics.completedOrders.length} {isHindi ? 'चुकता बिल' : 'Paid Bills'}
                            </span>
                          </div>
                          <div className={styles.kpiTitleGroup}>
                            <span className={styles.kpiCardTag}>{isHindi ? 'औसत बिल मूल्य (AOV)' : 'Average Bill Value'}</span>
                            <div className={styles.kpiBigNum}>
                              {isFilterLoading ? (
                                <ShimmerBlock width="110px" height="28px" borderRadius="6px" />
                              ) : (
                                `₹${Math.round(metrics.avgTicket || 0).toLocaleString('en-IN')}`
                              )}
                            </div>
                          </div>
                          <div className={styles.kpiFooterMeta}>
                            <span>{isFilterLoading ? (isHindi ? 'अपडेट जारी...' : 'Updating average...') : (isHindi ? 'प्रति ऑर्डर औसत' : 'Per order average')}</span>
                            {isFilterLoading ? (
                              <ShimmerBlock width="22px" height="22px" borderRadius="50%" />
                            ) : metrics.avgTicket > 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#fffbeb',
                                color: '#d97706',
                                border: '1px solid #fde68a'
                              }} title="Positive Average">
                                <TrendingUp size={13} strokeWidth={2.5} />
                              </div>
                            ) : metrics.avgTicket < 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca'
                              }} title="Negative Average">
                                <TrendingDown size={13} strokeWidth={2.5} />
                              </div>
                            ) : (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #e2e8f0'
                              }} title="Neutral / Live Telemetry">
                                <Activity size={13} strokeWidth={2.2} />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}

                      {/* Card 4: Total Orders */}
                      {activeKpiModal === 'orders' ? (
                        <div
                          className={`${styles.kpiCardModern} ${styles.kpiCardSky}`}
                          style={{ opacity: 0, pointerEvents: 'none', visibility: 'hidden' }}
                          aria-hidden="true"
                        />
                      ) : (
                        <motion.div
                          layoutId="kpi-card-orders"
                          className={`${styles.kpiCardModern} ${styles.kpiCardSky}`}
                          onClick={() => setActiveKpiModal('orders')}
                          style={{
                            cursor: 'pointer',
                            pointerEvents: activeKpiModal ? 'none' : 'auto'
                          }}
                          title="Click to view detailed Orders breakdown"
                        >
                          <div className={styles.kpiTopRow}>
                            <div className={`${styles.kpiIconBox} ${styles.kpiIconSky}`}>
                              <ShoppingBag size={16} />
                            </div>
                            <span className={`${styles.kpiPillBadge} ${liveActiveOrdersCount > 0 ? styles.kpiPillPositive : styles.kpiPillNeutral}`} title={hasTableSuite ? "Active orders in kitchen & dining floor" : "Active orders at counter"}>
                              {liveActiveOrdersCount} {hasTableSuite ? (isHindi ? 'किचन कतार में' : 'In Kitchen Queue') : (isHindi ? 'सक्रिय काउंटर' : 'Counter Active')}
                            </span>
                          </div>
                          <div className={styles.kpiTitleGroup}>
                            <span className={styles.kpiCardTag}>
                              {isHindi ? `कुल ऑर्डर्स (${dateRange === 'today' ? 'आज' : dateRange === 'this_week' ? 'इस सप्ताह' : dateRange === 'this_month' ? 'इस महीने' : dateRange === 'all' ? 'कुल समय' : 'फ़िल्टर किया'})` : `Total Orders (${dateRange === 'today' ? 'Today' : dateRange === 'this_week' ? 'This Week' : dateRange === 'this_month' ? 'This Month' : dateRange === 'all' ? 'All Time' : 'Filtered'})`}
                            </span>
                            <div className={styles.kpiBigNum}>
                              {isFilterLoading ? (
                                <ShimmerBlock width="80px" height="28px" borderRadius="6px" />
                              ) : (
                                metrics.totalOrdersCount
                              )}
                            </div>
                          </div>
                          <div className={styles.kpiFooterMeta}>
                            <span>{isFilterLoading ? (isHindi ? 'गिनती जारी...' : 'Updating count...') : hasTableSuite ? (isHindi ? `${metrics.completedOrders?.length || 0} पूर्ण • ${metrics.activeOrders?.length || 0} किचन में` : `${metrics.completedOrders?.length || 0} completed • ${metrics.activeOrders?.length || 0} in kitchen`) : (isHindi ? `${metrics.completedOrders?.length || 0} पूर्ण • ${metrics.activeOrders?.length || 0} सक्रिय` : `${metrics.completedOrders?.length || 0} completed • ${metrics.activeOrders?.length || 0} active`)}</span>
                            {isFilterLoading ? (
                              <ShimmerBlock width="22px" height="22px" borderRadius="50%" />
                            ) : metrics.totalOrdersCount > 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#f0f9ff',
                                color: '#0284c7',
                                border: '1px solid #bae6fd'
                              }} title="Active Volume">
                                <TrendingUp size={13} strokeWidth={2.5} />
                              </div>
                            ) : metrics.totalOrdersCount < 0 ? (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca'
                              }} title="Negative Volume">
                                <TrendingDown size={13} strokeWidth={2.5} />
                              </div>
                            ) : (
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #e2e8f0'
                              }} title="Neutral / Live Telemetry">
                                <Activity size={13} strokeWidth={2.2} />
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </div>

                    {/* EXPANDING SHARED-LAYOUT CARD POPUP (Zero Essay, Pure Real Numbers, Card Grows in Size) */}
                    <AnimatePresence>
                      {activeKpiModal && (
                        <motion.div
                          key="kpi-backdrop"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{
                            position: 'fixed',
                            inset: 0,
                            background: 'rgba(15, 23, 42, 0.45)',
                            backdropFilter: 'blur(4px)',
                            WebkitBackdropFilter: 'blur(4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 999999,
                            padding: '16px'
                          }}
                          onClick={() => setActiveKpiModal(null)}
                        >
                          <motion.div
                            layoutId={`kpi-card-${activeKpiModal}`}
                            transition={{
                              type: 'spring',
                              damping: 26,
                              stiffness: 280
                            }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              background: '#ffffff',
                              borderRadius: '18px',
                              width: '100%',
                              maxWidth: '420px',
                              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.32), 0 0 0 1px rgba(15, 23, 42, 0.08)',
                              border: '1px solid #e2e8f0',
                              padding: '18px 20px',
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                          >
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.16, delay: 0.05 }}
                            >
                              {/* Compact Header */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <div style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: activeKpiModal === 'gross' ? '#ecfdf5' : activeKpiModal === 'net' ? '#eef2ff' : activeKpiModal === 'aov' ? '#fffbeb' : '#f0f9ff',
                                    color: activeKpiModal === 'gross' ? '#059669' : activeKpiModal === 'net' ? '#4f46e5' : activeKpiModal === 'aov' ? '#d97706' : '#0284c7'
                                  }}>
                                    {activeKpiModal === 'gross' && <IndianRupee size={18} />}
                                    {activeKpiModal === 'net' && <TrendingUp size={18} />}
                                    {activeKpiModal === 'aov' && <Receipt size={18} />}
                                    {activeKpiModal === 'orders' && <ShoppingBag size={18} />}
                                  </div>
                                  <div>
                                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                                      {activeKpiModal === 'gross' && (isHindi ? 'सकल राजस्व का विवरण' : 'Gross Sales Breakdown')}
                                      {activeKpiModal === 'net' && (isHindi ? 'शुद्ध बिक्री का विवरण' : 'Net Sales (Excl. Tax)')}
                                      {activeKpiModal === 'aov' && (isHindi ? 'औसत बिल मूल्य (AOV)' : 'Average Order Value')}
                                      {activeKpiModal === 'orders' && (isHindi ? 'ऑर्डर्स का विवरण' : 'Orders Volume Breakdown')}
                                    </h3>
                                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                                      {dateRange === 'today' ? 'Today' : dateRange === 'this_week' ? 'This Week' : dateRange === 'this_month' ? 'This Month' : dateRange === 'all' ? 'All Time' : 'Filtered'} • Live Sync
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setActiveKpiModal(null)}
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: '50%',
                                    border: 'none',
                                    background: '#f1f5f9',
                                    color: '#64748b',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.15s ease'
                                  }}
                                  title="Close"
                                >
                                  <X size={15} />
                                </button>
                              </div>

                              {/* Compact Primary Metric Hero */}
                              <div style={{
                                background: activeKpiModal === 'gross' ? 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)' : activeKpiModal === 'net' ? 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' : activeKpiModal === 'aov' ? 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)' : 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                                borderRadius: '12px',
                                padding: '12px 14px',
                                marginBottom: '14px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                border: '1px solid rgba(0,0,0,0.04)'
                              }}>
                                <div>
                                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: activeKpiModal === 'gross' ? '#065f46' : activeKpiModal === 'net' ? '#3730a3' : activeKpiModal === 'aov' ? '#92400e' : '#075985', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block' }}>
                                    {activeKpiModal === 'gross' ? 'TOTAL GROSS' : activeKpiModal === 'net' ? 'NET CASH VALUE' : activeKpiModal === 'aov' ? 'PER ORDER AVERAGE' : 'TOTAL COUNT'}
                                  </span>
                                  <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.1, marginTop: '2px' }}>
                                    {activeKpiModal === 'orders'
                                      ? `${metrics.totalOrdersCount} Orders`
                                      : `₹${Math.round(activeKpiModal === 'gross' ? metrics.grossSales : activeKpiModal === 'net' ? metrics.netSales : metrics.avgTicket).toLocaleString('en-IN')}`}
                                  </div>
                                </div>
                                <span style={{ fontSize: '11px', color: '#475569', textAlign: 'right', maxWidth: '140px', lineHeight: 1.3 }}>
                                  {activeKpiModal === 'gross' && `Paid Bills Only`}
                                  {activeKpiModal === 'net' && (metrics.isTaxEnabled ? `Excl. ${metrics.gstRate}% GST` : `Zero Tax`)}
                                  {activeKpiModal === 'aov' && `Across ${metrics.completedOrders.length} paid bills`}
                                  {activeKpiModal === 'orders' && `${metrics.completedOrders.length} paid, ${metrics.activeOrders.length} ${hasTableSuite ? 'kitchen' : 'active'}`}
                                </span>
                              </div>

                              {/* Arithmetic & Component Breakdown Table */}
                              <div style={{ marginBottom: '14px' }}>
                                <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                                  {activeKpiModal === 'gross' && (
                                    <>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Settled Paid Bills ({metrics.completedOrders.length}):</span>
                                        <strong style={{ color: '#059669' }}>₹{Math.round(metrics.grossSales).toLocaleString('en-IN')}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>{hasTableSuite ? 'Active / Kitchen Orders' : 'Active Orders'} ({metrics.activeOrders.length}):</span>
                                        <strong style={{ color: '#64748b' }}>₹{Math.round(metrics.activePipelineSales).toLocaleString('en-IN')} (Unpaid)</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Realized Gross Turnover:</span>
                                        <strong style={{ color: '#059669' }}>₹{Math.round(metrics.grossSales).toLocaleString('en-IN')}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', fontSize: '11.5px', color: '#64748b' }}>
                                        <span>Applicable GST / Taxes ({metrics.isTaxEnabled ? `${metrics.gstRate}%` : '0%'}):</span>
                                        <span>₹{Math.max(0, Math.round(metrics.taxAmount)).toLocaleString('en-IN')}</span>
                                      </div>
                                    </>
                                  )}

                                  {activeKpiModal === 'net' && (
                                    <>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Gross Billed Turnover:</span>
                                        <strong style={{ color: '#0f172a' }}>₹{Math.round(metrics.grossSales).toLocaleString('en-IN')}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#fef2f2', borderBottom: '1px solid #f1f5f9', fontSize: '12px', color: '#b91c1c' }}>
                                        <span>Less: GST & Taxes ({metrics.isTaxEnabled ? `${metrics.gstRate}%` : '0%'}):</span>
                                        <strong>-₹{Math.max(0, Math.round(metrics.taxAmount)).toLocaleString('en-IN')}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#eef2ff', borderBottom: '1px solid #e0e7ff', fontSize: '12.5px', fontWeight: 700, color: '#3730a3' }}>
                                        <span>Net In-Hand Sales:</span>
                                        <span>₹{Math.round(metrics.netSales).toLocaleString('en-IN')}</span>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', fontSize: '11.5px', color: '#475569' }}>
                                        <span>Est. Net Margin ({metrics.marginPercent}%):</span>
                                        <strong style={{ color: '#16a34a' }}>₹{Math.round(metrics.netProfit).toLocaleString('en-IN')}</strong>
                                      </div>
                                    </>
                                  )}

                                  {activeKpiModal === 'aov' && (
                                    <>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Total Realized Revenue:</span>
                                        <strong style={{ color: '#0f172a' }}>₹{Math.round(metrics.grossSales).toLocaleString('en-IN')}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Paid Settled Bills:</span>
                                        <strong style={{ color: '#0f172a' }}>{metrics.completedOrders.length}</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#fffbeb', fontSize: '12.5px', fontWeight: 700, color: '#b45309' }}>
                                        <span>Average Value per Paid Bill:</span>
                                        <span>₹{Math.round(metrics.avgTicket).toLocaleString('en-IN')}</span>
                                      </div>
                                    </>
                                  )}

                                  {activeKpiModal === 'orders' && (
                                    <>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Settled & Completed:</span>
                                        <strong style={{ color: '#16a34a' }}>{metrics.completedOrders.length} orders</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>{hasTableSuite ? 'In Kitchen Queue:' : 'Active Counter:'}</span>
                                        <strong style={{ color: '#ea580c' }}>{metrics.activeOrders.length} orders</strong>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#ffffff', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                        <span style={{ color: '#64748b' }}>Cancelled / Voided:</span>
                                        <strong style={{ color: '#dc2626' }}>{metrics.cancelledOrders?.length || 0} orders</strong>
                                      </div>
                                      {(metrics.otherOrders?.length || 0) > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', fontSize: '12px' }}>
                                          <span style={{ color: '#64748b' }}>Other Statuses:</span>
                                          <strong style={{ color: '#64748b' }}>{metrics.otherOrders.length} orders</strong>
                                        </div>
                                      )}
                                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f0f9ff', fontSize: '12.5px', fontWeight: 700, color: '#0369a1' }}>
                                        <span>Total Registered:</span>
                                        <span>{metrics.totalOrdersCount} orders</span>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Payment Modes Mini-Grid */}
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(4, 1fr)',
                                gap: '6px',
                                background: '#f8fafc',
                                padding: '8px 10px',
                                borderRadius: '10px',
                                border: '1px solid #e2e8f0',
                                textAlign: 'center'
                              }}>
                                <div>
                                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>Cash</div>
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>₹{(metrics.paymentBreakdown?.Cash || 0).toLocaleString('en-IN')}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>UPI / QR</div>
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>₹{(metrics.paymentBreakdown?.UPI || 0).toLocaleString('en-IN')}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>Card</div>
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>₹{(metrics.paymentBreakdown?.Card || 0).toLocaleString('en-IN')}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>Khata</div>
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>₹{(metrics.paymentBreakdown?.Khata || 0).toLocaleString('en-IN')}</div>
                                </div>
                              </div>
                            </motion.div>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* EXPANDING PAYMENT METHOD ORDERS AUDIT POPUP (Shared Layout Animation identical to Gross KPI) */}
                    <AnimatePresence>
                      {activePaymentModal && (() => {
                        const allMethods = [
                          {
                            id: 'cash',
                            name: isHindi ? 'कैश (रोकड़)' : 'Cash in Register',
                            shortName: 'Cash',
                            amt: metrics.paymentBreakdown?.Cash || 0,
                            orders: metrics.paymentCounts?.Cash || 0,
                            color: '#10b981',
                            bgLight: '#ecfdf5',
                            Icon: Banknote
                          },
                          {
                            id: 'upi',
                            name: isHindi ? 'यूपीआई / ऑनलाइन' : 'UPI / GPay / QR',
                            shortName: 'UPI',
                            amt: metrics.paymentBreakdown?.UPI || 0,
                            orders: metrics.paymentCounts?.UPI || 0,
                            color: '#3b82f6',
                            bgLight: '#eff6ff',
                            Icon: Smartphone
                          },
                          {
                            id: 'card',
                            name: isHindi ? 'कार्ड (डेबिट/क्रेडिट)' : 'Debit / Credit Card',
                            shortName: 'Card',
                            amt: metrics.paymentBreakdown?.Card || 0,
                            orders: metrics.paymentCounts?.Card || 0,
                            color: '#8b5cf6',
                            bgLight: '#f5f3ff',
                            Icon: CreditCard
                          },
                          {
                            id: 'khata',
                            name: isHindi ? 'खाता (उधार लेजर)' : 'Khata / Borrow Credit',
                            shortName: 'Khata',
                            amt: metrics.paymentBreakdown?.Khata || 0,
                            orders: metrics.paymentCounts?.Khata || 0,
                            color: '#f59e0b',
                            bgLight: '#fffbeb',
                            Icon: BookOpen
                          }
                        ];

                        const curMethod = allMethods.find(m => m.id === activePaymentModal) || allMethods[1];
                        const CurIcon = curMethod.Icon;

                        // Source orders strictly from the currently filtered dashboardOrders
                        const srcOrders = Array.isArray(dashboardOrders) ? dashboardOrders : [];

                        // Filter by payment method
                        const methodOrders = srcOrders.filter(o => {
                          if (o.status === 'cancelled') return false;
                          const rawM = String(o.paymentMethod || o.items?.find(it => it.itemPaymentMethod)?.itemPaymentMethod || '').toLowerCase();
                          const isPaid = (o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid;

                          if (activePaymentModal === 'upi') {
                            return rawM.includes('upi') || rawM.includes('gpay') || rawM.includes('phonepe') || rawM.includes('paytm') || rawM.includes('qr') || rawM.includes('online');
                          }
                          if (activePaymentModal === 'card') {
                            return rawM.includes('card') || rawM.includes('debit') || rawM.includes('credit');
                          }
                          if (activePaymentModal === 'khata') {
                            return rawM.includes('khata') || rawM.includes('borrow') || rawM.includes('ledger') || o.paymentStatus === 'khata';
                          }
                          // Default: cash
                          return rawM.includes('cash') || (!rawM && isPaid);
                        });

                        const totalMethodAmount = methodOrders.reduce((sum, o) => sum + getOrderAmount(o), 0);
                        const paidOrders = methodOrders.filter(o => (o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid);
                        const unpaidOrders = methodOrders.filter(o => !((o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid));

                        // Filter by status tab (all / paid / unpaid)
                        let statusFiltered = methodOrders;
                        if (paymentModalStatusTab === 'paid') statusFiltered = paidOrders;
                        else if (paymentModalStatusTab === 'unpaid') statusFiltered = unpaidOrders;

                        // Filter by search query
                        const finalOrders = statusFiltered.filter(o => {
                          if (!paymentModalSearch.trim()) return true;
                          const q = paymentModalSearch.toLowerCase().trim();
                          const ordNum = String(o.orderNumber || o._id?.slice(-5) || '').toLowerCase();
                          const cust = String(o.customerName || o.customerDetails?.name || '').toLowerCase();
                          const ph = String(o.customerPhone || o.customerDetails?.phone || '').toLowerCase();
                          const tbl = String(o.tableNumber || o.table || '').toLowerCase();
                          return ordNum.includes(q) || cust.includes(q) || ph.includes(q) || tbl.includes(q);
                        });

                        return (
                          <motion.div
                            key="payment-backdrop"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            style={{
                              position: 'fixed',
                              inset: 0,
                              background: 'rgba(15, 23, 42, 0.45)',
                              backdropFilter: 'blur(4px)',
                              WebkitBackdropFilter: 'blur(4px)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: 999999,
                              padding: '16px'
                            }}
                            onClick={() => { setActivePaymentModal(null); setSelectedPaymentOrder(null); }}
                          >
                            <motion.div
                              layoutId={`payment-card-${activePaymentModal}`}
                              transition={{
                                type: 'spring',
                                damping: 26,
                                stiffness: 280
                              }}
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                background: '#ffffff',
                                borderRadius: '18px',
                                width: '100%',
                                maxWidth: '980px',
                                maxHeight: '88vh',
                                display: 'flex',
                                flexDirection: 'column',
                                boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.32), 0 0 0 1px rgba(15, 23, 42, 0.08)',
                                border: '1px solid #e2e8f0',
                                position: 'relative',
                                overflow: 'hidden'
                              }}
                            >
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.16, delay: 0.05 }}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  height: '100%',
                                  maxHeight: '88vh',
                                  overflow: 'hidden'
                                }}
                              >
                                {/* Single Clean Header */}
                                <div style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '14px 20px',
                                  borderBottom: '1px solid #e2e8f0',
                                  background: '#ffffff',
                                  gap: '14px',
                                  flexWrap: 'wrap'
                                }}>
                                  <div>
                                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                                      {curMethod.name} Orders & Collections
                                    </h3>
                                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                                      {dateRange === 'today' ? 'Today' : dateRange === 'this_week' ? 'This Week' : dateRange === 'this_month' ? 'This Month' : dateRange === 'all' ? 'All Time' : 'Filtered'} • {methodOrders.length} orders registered
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {/* Search Box */}
                                    <div style={{
                                      position: 'relative',
                                      display: 'flex',
                                      alignItems: 'center',
                                      width: '210px'
                                    }}>
                                      <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: 8, pointerEvents: 'none' }} />
                                      <input
                                        type="text"
                                        placeholder={hasTableSuite && !isCounterBillingOnly ? "Search order #, table, customer..." : "Search order #, customer, phone..."}
                                        value={paymentModalSearch}
                                        onChange={(e) => setPaymentModalSearch(e.target.value)}
                                        style={{
                                          width: '100%',
                                          padding: '5px 24px 5px 26px',
                                          borderRadius: '7px',
                                          border: '1px solid #cbd5e1',
                                          background: '#f8fafc',
                                          fontSize: '11.5px',
                                          color: '#0f172a',
                                          outline: 'none'
                                        }}
                                      />
                                      {paymentModalSearch && (
                                        <button
                                          type="button"
                                          onClick={() => setPaymentModalSearch('')}
                                          style={{ position: 'absolute', right: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
                                        >
                                          <X size={11} />
                                        </button>
                                      )}
                                    </div>

                                    {/* Total Amount Pill */}
                                    <div style={{
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      color: '#0f172a',
                                      background: '#f8fafc',
                                      padding: '5px 12px',
                                      borderRadius: '7px',
                                      border: '1px solid #e2e8f0',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      Total: <span style={{ color: curMethod.color }}>₹{Math.round(totalMethodAmount).toLocaleString('en-IN')}</span>
                                    </div>

                                    {/* Open in Orders Directory Button */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOrdersInitialFilter(activePaymentModal);
                                        setActivePaymentModal(null);
                                        setSelectedPaymentOrder(null);
                                        handleTabChange('orders');
                                      }}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '5px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid #cbd5e1',
                                        background: '#ffffff',
                                        color: '#334155',
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                      }}
                                      title="Open in full Orders Directory view"
                                    >
                                      <span>Orders Directory</span>
                                      <ArrowRight size={13} />
                                    </button>

                                    {/* Close Button */}
                                    <button
                                      type="button"
                                      onClick={() => { setActivePaymentModal(null); setSelectedPaymentOrder(null); }}
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: '50%',
                                        border: 'none',
                                        background: '#f1f5f9',
                                        color: '#64748b',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transition: 'all 0.15s ease'
                                      }}
                                      title="Close"
                                    >
                                      <X size={15} />
                                    </button>
                                  </div>
                                </div>

                                {/* Table Body (Scrollable) */}
                                <div style={{ flex: 1, overflowY: 'auto', maxHeight: 'calc(88vh - 70px)' }}>
                                  {finalOrders.length === 0 ? (
                                    <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b' }}>
                                      <AlertTriangle size={28} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155' }}>
                                        No {curMethod.name} orders found
                                      </div>
                                      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                                        {paymentModalSearch ? 'Try a different search term or clear the filter.' : 'No orders recorded under this payment method for the selected period.'}
                                      </div>
                                    </div>
                                  ) : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                                      <thead>
                                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 10 }}>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>ORDER ID</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{hasTableSuite && !isCounterBillingOnly ? 'TABLE NO' : 'CHANNEL'}</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>CUSTOMER</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>PHONE NUMBER</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>PAYMENT</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>DATE & TIME</th>
                                          <th style={{ padding: '10px 16px', fontWeight: 700, color: '#475569', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'right' }}>TOTAL AMOUNT</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {finalOrders.map((ord) => {
                                          const isPaid = (ord.paymentStatus || '').toLowerCase() === 'paid' || ord.isPaid;
                                          const rawM = String(ord.paymentMethod || ord.items?.find(it => it.itemPaymentMethod)?.itemPaymentMethod || '').toLowerCase();

                                          let methodLabel = curMethod.shortName;
                                          if (rawM.includes('upi') || rawM.includes('gpay') || rawM.includes('qr') || rawM.includes('online')) methodLabel = 'UPI';
                                          else if (rawM.includes('card')) methodLabel = 'Card';
                                          else if (rawM.includes('khata')) methodLabel = 'Khata';
                                          else if (rawM.includes('cash')) methodLabel = 'Cash';

                                          const ordAmt = getOrderAmount(ord);
                                          const custPhone = ord.customerPhone || ord.customerDetails?.phone || '';

                                          return (
                                            <tr
                                              key={ord._id}
                                              onClick={() => setSelectedPaymentOrder(ord)}
                                              style={{
                                                borderBottom: '1px solid #f1f5f9',
                                                cursor: 'pointer',
                                                transition: 'background 0.12s ease'
                                              }}
                                              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                                              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                              title="Click row to view bill details"
                                            >
                                              {/* ORDER ID */}
                                              <td style={{ padding: '10px 16px', fontWeight: 700, color: '#0f172a' }}>
                                                #{ord.orderNumber || ord._id?.slice(-5)}
                                              </td>

                                              {/* TABLE NO */}
                                              <td style={{ padding: '10px 16px' }}>
                                                <span style={{
                                                  background: '#eff6ff',
                                                  color: '#2563eb',
                                                  padding: '2px 8px',
                                                  borderRadius: '6px',
                                                  fontWeight: 600,
                                                  fontSize: '11px',
                                                  border: '1px solid #dbeafe'
                                                }}>
                                                  {hasTableSuite && !isCounterBillingOnly
                                                    ? (ord.tableNumber && !['walk-in', 'counter', 'takeaway'].includes(String(ord.tableNumber).toLowerCase()) ? `Table ${ord.tableNumber}` : (ord.tableNumber || ord.table || 'Takeaway'))
                                                    : 'Counter / Walk-in'}
                                                </span>
                                              </td>

                                              {/* CUSTOMER */}
                                              <td style={{ padding: '10px 16px', color: '#334155', fontWeight: 500 }}>
                                                {ord.customerName || ord.customerDetails?.name || 'Guest'}
                                              </td>

                                              {/* PHONE NUMBER */}
                                              <td style={{ padding: '10px 16px', color: '#64748b', fontFamily: custPhone ? 'monospace' : 'inherit' }}>
                                                {custPhone && custPhone !== 'Not Provided' ? custPhone : '—'}
                                              </td>

                                              {/* PAYMENT (Paid • UPI, Paid • Cash, Paid • Card, etc. or Unpaid) */}
                                              <td style={{ padding: '10px 16px' }}>
                                                {isPaid ? (
                                                  <span style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    padding: '2px 8px',
                                                    borderRadius: '9999px',
                                                    fontSize: '11px',
                                                    fontWeight: 600,
                                                    background: curMethod.bgLight,
                                                    color: curMethod.color,
                                                    border: `1px solid ${curMethod.color}40`
                                                  }}>
                                                    <CheckCircle2 size={11} />
                                                    <span>Paid • {methodLabel}</span>
                                                  </span>
                                                ) : (
                                                  <span style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    padding: '2px 8px',
                                                    borderRadius: '9999px',
                                                    fontSize: '11px',
                                                    fontWeight: 600,
                                                    background: '#fef2f2',
                                                    color: '#b91c1c',
                                                    border: '1px solid #fecaca'
                                                  }}>
                                                    <Clock size={11} />
                                                    <span>Unpaid</span>
                                                  </span>
                                                )}
                                              </td>

                                              {/* DATE & TIME */}
                                              <td style={{ padding: '10px 16px', color: '#64748b', fontSize: '11.5px' }}>
                                                {formatDateTime(ord.createdAt)}
                                              </td>

                                              {/* TOTAL AMOUNT */}
                                              <td style={{ padding: '10px 16px', fontWeight: 700, color: '#059669', fontSize: '12.5px', textAlign: 'right' }}>
                                                ₹{Math.round(ordAmt).toLocaleString('en-IN')}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  )}
                                </div>
                              </motion.div>
                            </motion.div>
                          </motion.div>
                        );
                      })()}

                      {/* Itemized Bill View Drawer / Modal for selected payment order */}
                      {selectedPaymentOrder && (
                        <motion.div
                          key="payment-order-drawer"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          style={{
                            position: 'fixed',
                            inset: 0,
                            background: 'rgba(15, 23, 42, 0.45)',
                            backdropFilter: 'blur(3px)',
                            zIndex: 1000000,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '16px'
                          }}
                          onClick={() => setSelectedPaymentOrder(null)}
                        >
                          <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              background: '#ffffff',
                              borderRadius: '16px',
                              width: '100%',
                              maxWidth: '460px',
                              maxHeight: '90vh',
                              display: 'flex',
                              flexDirection: 'column',
                              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
                              border: '1px solid #e2e8f0',
                              overflow: 'hidden'
                            }}
                          >
                            {/* Bill Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: 32, height: 32, borderRadius: '8px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Receipt size={16} />
                                </div>
                                <div>
                                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                                    Order #{selectedPaymentOrder.orderNumber || selectedPaymentOrder._id?.slice(-5)}
                                  </h4>
                                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                                    {hasTableSuite && !isCounterBillingOnly
                                      ? `${selectedPaymentOrder.tableNumber && !['walk-in', 'counter', 'takeaway'].includes(String(selectedPaymentOrder.tableNumber).toLowerCase()) ? `Table ${selectedPaymentOrder.tableNumber}` : (selectedPaymentOrder.tableNumber || selectedPaymentOrder.table || 'Takeaway')} • `
                                      : 'Counter / Walk-in • '}{formatDateTime(selectedPaymentOrder.createdAt)}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedPaymentOrder(null)}
                                style={{ width: 28, height: 28, borderRadius: '50%', border: 'none', background: '#f1f5f9', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              >
                                <X size={14} />
                              </button>
                            </div>

                            {/* Customer & Items */}
                            <div style={{ padding: '14px 18px', flex: 1, overflowY: 'auto' }}>
                              {/* Customer row */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8fafc', borderRadius: '8px', marginBottom: '12px', fontSize: '12px' }}>
                                <div>
                                  <strong style={{ color: '#0f172a' }}>{selectedPaymentOrder.customerName || selectedPaymentOrder.customerDetails?.name || 'Guest Diner'}</strong>
                                  {selectedPaymentOrder.customerPhone && <div style={{ color: '#64748b', fontSize: '11px' }}>📞 {selectedPaymentOrder.customerPhone}</div>}
                                </div>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  {(selectedPaymentOrder.customerPhone || selectedPaymentOrder.customerDetails?.phone) && (
                                    <button
                                      type="button"
                                      onClick={() => openWhatsappBill(selectedPaymentOrder, tenantInfo)}
                                      style={{ border: 'none', background: '#dcfce7', color: '#16a34a', padding: '5px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                      <MessageSquare size={12} /> WhatsApp
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => printOrderBill(selectedPaymentOrder, tenantInfo)}
                                    style={{ border: 'none', background: '#f1f5f9', color: '#334155', padding: '5px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
                                  >
                                    <Printer size={12} /> Print
                                  </button>
                                </div>
                              </div>

                              {/* Items list */}
                              <div style={{ fontSize: '12px', border: '1px solid #f1f5f9', borderRadius: '8px', overflow: 'hidden', marginBottom: '12px' }}>
                                {(selectedPaymentOrder.items || []).map((it, idx) => (
                                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 10px', borderBottom: idx < selectedPaymentOrder.items.length - 1 ? '1px solid #f8fafc' : 'none' }}>
                                    <div>
                                      <span style={{ fontWeight: 600, color: '#1e293b' }}>{it.name || it.item?.name || 'Item'}</span>
                                      <span style={{ color: '#64748b', marginLeft: '6px', fontSize: '11px' }}>×{it.quantity || 1}</span>
                                    </div>
                                    <strong style={{ color: '#0f172a' }}>₹{Math.round((Number(it.price) || 0) * (Number(it.quantity) || 1))}</strong>
                                  </div>
                                ))}
                              </div>

                              {/* Calculation Summary */}
                              <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>Subtotal</span>
                                  <span>₹{Math.round(selectedPaymentOrder.subTotal || getOrderAmount(selectedPaymentOrder))}</span>
                                </div>
                                {Number(selectedPaymentOrder.taxAmount) > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                    <span>Taxes & GST</span>
                                    <span>₹{Math.round(selectedPaymentOrder.taxAmount)}</span>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '13px', color: '#0f172a', paddingTop: '4px', borderTop: '1px solid #e2e8f0' }}>
                                  <span>Total Amount</span>
                                  <span style={{ color: '#059669' }}>₹{Math.round(getOrderAmount(selectedPaymentOrder))}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginTop: '4px', color: '#475569' }}>
                                  <span>Payment Status:</span>
                                  <strong style={{ color: ((selectedPaymentOrder.paymentStatus || '').toLowerCase() === 'paid' || selectedPaymentOrder.isPaid) ? '#059669' : '#dc2626' }}>
                                    {((selectedPaymentOrder.paymentStatus || '').toLowerCase() === 'paid' || selectedPaymentOrder.isPaid)
                                      ? `PAID • ${(selectedPaymentOrder.paymentMethod || 'UPI').toUpperCase()}`
                                      : 'UNPAID'}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* 6. MIDDLE SPLIT: HIGH-TECH REVENUE CHART + LIVE ORDERS FEED */}
                    <div className={styles.dashSplitGridModern}>
                      {/* Left: High-Tech Dynamic Chart Panel */}
                      <div className={styles.chartPanelCardModern} style={{ position: 'relative' }}>
                        {/* Top Bar with Title, Insight Chip & Controls */}
                        <div className={styles.chartTopBar}>
                          <div className={styles.chartTitleWrap}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>{isHindi ? 'राजस्व गति एवं विश्लेषण' : 'Revenue Velocity & Telemetry'}</h3>
                              {metrics.peakInsight && (
                                <span style={{
                                  fontSize: '11px',
                                  fontWeight: 500,
                                  padding: '2px 9px',
                                  borderRadius: '100px',
                                  background: '#ecfdf5',
                                  color: '#059669',
                                  border: '1px solid #d1fae5',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4
                                }}>
                                  {isHindi && typeof metrics.peakInsight === 'string' ? metrics.peakInsight.replace('Peak Rush:', 'व्यस्त समय:').replace('orders', 'ऑर्डर्स') : metrics.peakInsight}
                                </span>
                              )}
                            </div>
                            <p style={{ margin: '3px 0 0 0' }}>
                              {isHindi ? (
                                dateRange === 'today' ? 'आज का प्रति घंटा लाइव विश्लेषण' :
                                  dateRange === 'this_week' ? '7-दिनों का दैनिक विश्लेषण' :
                                    dateRange === 'this_month' ? 'मासिक विश्लेषण' :
                                      dateRange === 'all' ? 'कुल समय का विश्लेषण' :
                                        appliedCustomStartDate && appliedCustomEndDate
                                          ? `कस्टम अवधि विश्लेषण (${appliedCustomStartDate} से ${appliedCustomEndDate})`
                                          : 'कस्टम अवधि विश्लेषण (तिथियां चुनें)'
                              ) : (
                                dateRange === 'today' ? 'Real-time hourly telemetry for today' :
                                  dateRange === 'this_week' ? '7-day daily telemetry breakdown' :
                                    dateRange === 'this_month' ? '4-week monthly telemetry breakdown' :
                                      dateRange === 'all' ? 'All-time monthly telemetry breakdown' :
                                        appliedCustomStartDate && appliedCustomEndDate
                                          ? `Custom range telemetry (${appliedCustomStartDate} to ${appliedCustomEndDate})`
                                          : 'Custom range telemetry (Select dates & click Apply Filter)'
                              )}
                            </p>
                          </div>

                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            {/* Chart Style Toggle (Line vs Bars) */}
                            <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', gap: 2, border: '1px solid #e2e8f0' }}>
                              <button
                                type="button"
                                onClick={() => setChartDisplayType('area')}
                                title="Spline Line Chart"
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: chartDisplayType === 'area' ? '#ffffff' : 'transparent',
                                  color: chartDisplayType === 'area' ? '#4f46e5' : '#64748b',
                                  fontSize: '11px',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                  boxShadow: chartDisplayType === 'area' ? '0 1px 3px rgba(79, 70, 229, 0.08)' : 'none',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                {isHindi ? 'रेखा' : 'Line'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setChartDisplayType('bar')}
                                title="Column Bar Chart"
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: chartDisplayType === 'bar' ? '#ffffff' : 'transparent',
                                  color: chartDisplayType === 'bar' ? '#4f46e5' : '#64748b',
                                  fontSize: '11px',
                                  fontWeight: 500,
                                  cursor: 'pointer',
                                  boxShadow: chartDisplayType === 'bar' ? '0 1px 3px rgba(79, 70, 229, 0.08)' : 'none',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                {isHindi ? 'बार' : 'Bars'}
                              </button>
                            </div>

                            {/* Metric Mode Switcher (Revenue vs Orders) */}
                            <div className={styles.chartModeSwitch} style={{ border: '1px solid #e2e8f0' }}>
                              <button
                                type="button"
                                className={`${styles.chartModeBtn} ${chartMetricTab === 'revenue' ? styles.chartModeBtnActive : ''}`}
                                onClick={() => setChartMetricTab('revenue')}
                              >
                                {isHindi ? 'राजस्व (₹)' : 'Revenue (₹)'}
                              </button>
                              <button
                                type="button"
                                className={`${styles.chartModeBtn} ${chartMetricTab === 'orders' ? styles.chartModeBtnActive : ''}`}
                                onClick={() => setChartMetricTab('orders')}
                              >
                                {isHindi ? 'ऑर्डर्स (संख्या)' : 'Orders (#)'}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Chart Box with Floating Tooltip and SVG Engine */}
                        <div className={styles.chartCanvasBox} style={{ position: 'relative' }}>
                          {isFilterLoading && (
                            <div style={{
                              position: 'absolute',
                              inset: 0,
                              background: 'rgba(255, 255, 255, 0.88)',
                              backdropFilter: 'blur(3px)',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: 10,
                              borderRadius: '12px',
                              gap: 10
                            }}>
                              <Loader size={26} className={styles.spinIcon} color="#4f46e5" />
                              <span style={{ fontSize: '13px', fontWeight: 500, color: '#475569' }}>
                                Loading Telemetry...
                              </span>
                            </div>
                          )}

                          {/* Floating Interactive Tooltip on Hover */}
                          {hoveredDataPoint && (
                            <div style={{
                              position: 'absolute',
                              left: `${Math.min(80, Math.max(10, (hoveredDataPoint.x / 700) * 100))}%`,
                              top: `${Math.max(10, (hoveredDataPoint.y / 185) * 100 - 35)}%`,
                              transform: 'translate(-50%, -100%)',
                              background: '#0f172a',
                              color: '#ffffff',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              fontSize: '11px',
                              fontWeight: 500,
                              pointerEvents: 'none',
                              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                              zIndex: 20,
                              whiteSpace: 'nowrap'
                            }}>
                              <div style={{ color: '#94a3b8', fontSize: '10px', marginBottom: 2 }}>{hoveredDataPoint.label}</div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span style={{ color: '#38bdf8', fontWeight: 600 }}>₹{hoveredDataPoint.revenue ? hoveredDataPoint.revenue.toLocaleString('en-IN') : (hoveredDataPoint.val || 0).toLocaleString('en-IN')}</span>
                                <span>•</span>
                                <span style={{ color: '#4ade80' }}>{hoveredDataPoint.orders !== undefined ? hoveredDataPoint.orders : hoveredDataPoint.val} Orders</span>
                              </div>
                            </div>
                          )}

                          {/* Empty Zero Sales State Banner */}
                          {metrics.grossSales === 0 && (
                            <div style={{
                              position: 'absolute',
                              top: '38%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              background: 'rgba(255, 255, 255, 0.95)',
                              border: '1px solid #e2e8f0',
                              padding: '6px 16px',
                              borderRadius: '100px',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              color: '#64748b',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              pointerEvents: 'none'
                            }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                              Live Telemetry Ready • Graph streams with first order
                            </div>
                          )}

                          <svg
                            className={styles.svgHighTech}
                            viewBox="0 0 700 185"
                            preserveAspectRatio="none"
                            onMouseLeave={() => setHoveredDataPoint(null)}
                          >
                            <defs>
                              <linearGradient id="glowRevGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                                <stop offset="60%" stopColor="#6366f1" stopOpacity="0.06" />
                                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                              </linearGradient>
                              <linearGradient id="glowOrderGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                              </linearGradient>
                              <linearGradient id="barRevGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#3b82f6" />
                                <stop offset="100%" stopColor="#6366f1" />
                              </linearGradient>
                              <linearGradient id="barOrderGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#34d399" />
                                <stop offset="100%" stopColor="#059669" />
                              </linearGradient>
                            </defs>

                            {/* Background Grid Lines */}
                            <line x1="0" y1="35" x2="700" y2="35" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                            <line x1="0" y1="75" x2="700" y2="75" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                            <line x1="0" y1="115" x2="700" y2="115" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                            <line x1="0" y1="155" x2="700" y2="155" stroke="#e2e8f0" strokeWidth="1.2" strokeDasharray={metrics.grossSales === 0 ? "4 4" : "none"} />

                            {/* BAR COLUMNS MODE */}
                            {chartDisplayType === 'bar' ? (
                              (chartMetricTab === 'revenue' ? metrics.revPoints : metrics.ordPoints)?.map((pt, i) => {
                                const barWidth = Math.min(38, 700 / (metrics.timeBuckets.length * 2.2));
                                const barHeight = Math.max(4, 155 - pt.y);
                                const isHovered = hoveredDataPoint && hoveredDataPoint.label === pt.label;

                                return (
                                  <g
                                    key={i}
                                    style={{ cursor: 'pointer' }}
                                    onMouseEnter={() => setHoveredDataPoint({
                                      ...pt,
                                      revenue: chartMetricTab === 'revenue' ? pt.val : pt.revenue,
                                      orders: chartMetricTab === 'orders' ? pt.val : pt.orders
                                    })}
                                  >
                                    <rect
                                      x={pt.x - barWidth / 2}
                                      y={pt.y}
                                      width={barWidth}
                                      height={barHeight}
                                      rx="5"
                                      fill={pt.val > 0 ? (chartMetricTab === 'revenue' ? 'url(#barRevGrad)' : 'url(#barOrderGrad)') : '#f1f5f9'}
                                      opacity={isHovered ? 1 : 0.88}
                                      style={{ transition: 'all 0.2s ease' }}
                                    />
                                    {pt.val > 0 && (
                                      <text
                                        x={pt.x}
                                        y={pt.y - 6}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight="600"
                                        fill="#475569"
                                      >
                                        {chartMetricTab === 'revenue' ? `₹${pt.val}` : pt.val}
                                      </text>
                                    )}
                                  </g>
                                );
                              })
                            ) : (
                              /* AREA SPLINE MODE */
                              chartMetricTab === 'revenue' ? (
                                <>
                                  <path
                                    d={metrics.revAreaPath}
                                    fill="url(#glowRevGrad)"
                                  />
                                  <path
                                    d={metrics.revPath}
                                    fill="none"
                                    stroke="#3b82f6"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                  />
                                  {metrics.revPoints?.map((pt, i) => (
                                    <g
                                      key={i}
                                      style={{ cursor: 'pointer' }}
                                      onMouseEnter={() => setHoveredDataPoint({
                                        ...pt,
                                        revenue: pt.val,
                                        orders: pt.orders
                                      })}
                                    >
                                      <circle
                                        cx={pt.x}
                                        cy={pt.y}
                                        r={hoveredDataPoint?.label === pt.label ? 5.5 : (pt.val > 0 ? 4 : 2.5)}
                                        fill="#3b82f6"
                                        stroke="#ffffff"
                                        strokeWidth="2"
                                        style={{ transition: 'all 0.15s ease' }}
                                      />
                                    </g>
                                  ))}
                                </>
                              ) : (
                                <>
                                  <path
                                    d={metrics.ordAreaPath}
                                    fill="url(#glowOrderGrad)"
                                  />
                                  <path
                                    d={metrics.ordPath}
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                  />
                                  {metrics.ordPoints?.map((pt, i) => (
                                    <g
                                      key={i}
                                      style={{ cursor: 'pointer' }}
                                      onMouseEnter={() => setHoveredDataPoint({
                                        ...pt,
                                        revenue: pt.revenue,
                                        orders: pt.val
                                      })}
                                    >
                                      <circle
                                        cx={pt.x}
                                        cy={pt.y}
                                        r={hoveredDataPoint?.label === pt.label ? 5.5 : (pt.val > 0 ? 4 : 2.5)}
                                        fill="#10b981"
                                        stroke="#ffffff"
                                        strokeWidth="2"
                                        style={{ transition: 'all 0.15s ease' }}
                                      />
                                    </g>
                                  ))}
                                </>
                              )
                            )}
                          </svg>

                          {/* Dynamic Bottom Time/Date Axis */}
                          <div className={styles.chartBottomAxis}>
                            {metrics.timeBuckets?.map((b, idx) => (
                              <span
                                key={idx}
                                style={{
                                  fontWeight: hoveredDataPoint?.label === b.label ? 600 : 500,
                                  color: hoveredDataPoint?.label === b.label ? '#0f172a' : '#64748b',
                                  cursor: 'pointer'
                                }}
                                onMouseEnter={() => {
                                  const pt = (chartMetricTab === 'revenue' ? metrics.revPoints : metrics.ordPoints)[idx];
                                  if (pt) setHoveredDataPoint({ ...pt, revenue: pt.val || pt.revenue, orders: pt.orders || pt.val });
                                }}
                              >
                                {b.shortLabel}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Bottom Summary Metric Bar */}
                        <div className={styles.chartSummaryFooter}>
                          <div className={styles.summaryStatItem}>
                            <span className={styles.summaryStatLabel}>Net Sales</span>
                            <span className={styles.summaryStatVal} title={`Exact: ₹${Math.round(metrics.netSales).toLocaleString('en-IN')}`}>
                              {isFilterLoading ? <Loader size={14} className={styles.spinIcon} color="#4f46e5" /> : formatIndianCurrency(metrics.netSales, { compact: true })}
                            </span>
                          </div>
                          <div className={styles.summaryStatItem}>
                            <span className={styles.summaryStatLabel}>Avg Bill Value</span>
                            <span className={styles.summaryStatVal}>
                              {isFilterLoading ? <Loader size={14} className={styles.spinIcon} color="#d97706" /> : `₹${Math.round(metrics.avgTicket).toLocaleString('en-IN')}`}
                            </span>
                          </div>
                          <div className={styles.summaryStatItem}>
                            <span className={styles.summaryStatLabel}>Total Volume</span>
                            <span className={styles.summaryStatVal}>
                              {isFilterLoading ? <Loader size={14} className={styles.spinIcon} color="#0284c7" /> : `${metrics.totalOrdersCount} Orders`}
                            </span>
                          </div>
                          {hasTableSuite ? (
                            <div className={styles.summaryStatItem}>
                              <span className={styles.summaryStatLabel}>Occupied Floor</span>
                              <span className={styles.summaryStatVal} style={{ color: (metrics.occupiedTablesCount || 0) > 0 ? '#b45309' : '#059669' }}>
                                {isFilterLoading ? (
                                  <Loader size={14} className={styles.spinIcon} color="#059669" />
                                ) : (metrics.occupiedTablesCount || 0) > 0 ? (
                                  `${metrics.occupiedTablesCount}/${tables.length || 4} Tables Busy`
                                ) : (
                                  'All Tables Free'
                                )}
                              </span>
                            </div>
                          ) : (
                            <div className={styles.summaryStatItem}>
                              <span className={styles.summaryStatLabel}>Active Counter</span>
                              <span className={styles.summaryStatVal} style={{ color: liveActiveOrdersCount > 0 ? '#b45309' : '#059669' }}>
                                {isFilterLoading ? (
                                  <Loader size={14} className={styles.spinIcon} color="#059669" />
                                ) : liveActiveOrdersCount > 0 ? (
                                  `${liveActiveOrdersCount} Active Orders`
                                ) : (
                                  'Counter Free'
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Live Kitchen & Orders Feed */}
                      <div className={styles.liveOrdersPanelModern}>
                        <div className={styles.liveHeaderRow}>
                          <div className={styles.liveTitleBlock}>
                            <h3>{isHindi ? 'लाइव ऑर्डर्स कतार' : 'Live Orders Queue'}</h3>
                            <span className={styles.liveCountPill}>
                              ● {liveActiveOrdersCount} {isHindi ? 'सक्रिय' : 'Active'}
                            </span>
                          </div>
                          <button
                            type="button"
                            className={styles.liveRefreshBtn}
                            onClick={() => { fetchOrders(); toast.success("Refreshed live queue"); }}
                            title="Refresh Queue"
                          >
                            <RefreshCw size={14} />
                          </button>
                        </div>

                        <div className={styles.liveCardsStream}>
                          {liveActiveOrders.slice(0, 5).map((order, oIdx) => {
                            const orderCode = order.orderNumber ? `#ORD-${order.orderNumber}` : `#${order._id?.slice(-5) || 'ORD'}`;
                            const totalAmt = Number(order.total || order.totalAmount) || 0;
                            const itemsCount = (order.items || []).reduce((s, it) => s + (it.quantity || 1), 0);
                            const tableText = (hasTableSuite && order.tableNumber && !['Walk-in', 'Counter', 'Takeaway'].includes(order.tableNumber))
                              ? formatTableBadge(order.tableNumber)
                              : (isHindi ? 'काउंटर वॉक-इन' : 'Counter Walk-in');

                            return (
                              <motion.div
                                key={order._id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.22, delay: oIdx * 0.05 }}
                                className={styles.liveTicketCard}
                              >
                                <div className={styles.ticketHead}>
                                  <span className={styles.ticketIdBadge}>{orderCode}</span>
                                  <span className={`${styles.ticketStatusPill} ${order.status === 'completed'
                                    ? styles.readyChip
                                    : order.status === 'preparing'
                                      ? styles.prepChip
                                      : styles.deliveryChip
                                    }`}>
                                    {isHindi ? (order.status === 'preparing' ? 'किचन में' : order.status === 'completed' ? 'तैयार' : order.status === 'pending' ? 'लंबित' : order.status) : order.status}
                                  </span>
                                </div>
                                <div className={styles.ticketBody}>
                                  <span>{tableText}</span>
                                </div>
                              </motion.div>
                            );
                          })}

                          {liveActiveOrders.length === 0 && (
                            <div className={styles.emptyLiveRadar}>
                              <div className={styles.radarPulseCircle}>
                                <Coffee size={24} />
                              </div>
                              <strong style={{ fontSize: '0.85rem', color: '#1e293b' }}>{isHindi ? 'कतार में कोई सक्रिय ऑर्डर नहीं है' : 'No active orders in queue'}</strong>
                              <span style={{ fontSize: '0.72rem' }}>
                                {isHindi
                                  ? (hasTableSuite ? 'क्यूआर कोड या पीओएस से नए ऑर्डर तुरंत यहां दिखाई देंगे।' : 'पीओएस काउंटर से नए ऑर्डर तुरंत यहां दिखाई देंगे।')
                                  : (hasTableSuite ? 'New orders from QR codes or POS will appear here instantly.' : 'New orders from POS counter will appear here instantly.')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 6.5. PAYMENT METHOD BREAKDOWN WITH EXECUTIVE DONUT GRAPH */}
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      padding: '1.25rem 1.5rem',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                      marginBottom: '1.25rem'
                    }}>
                      {/* Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
                            color: '#4f46e5',
                            padding: '8px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <CreditCard size={18} />
                          </div>
                          <div>
                            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 600, color: '#0f172a', letterSpacing: '-0.01em' }}>
                              {isHindi ? 'भुगतान विधि एवं संग्रह विश्लेषण' : 'Payment Methods & Collections Breakdown'}
                            </h3>
                            <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 400 }}>
                              {isHindi ? 'वास्तविक समय में प्राप्त भुगतान का वितरण' : 'Real-time revenue split across registered settlement instruments'}
                            </span>
                          </div>
                        </div>

                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '0.78rem',
                          fontWeight: 500,
                          color: '#0f172a'
                        }}>
                          <span style={{ color: '#64748b' }}>{isHindi ? 'कुल शुद्ध बिक्री:' : 'Total (Net):'}</span>
                          <span style={{ color: '#16a34a', fontWeight: 600 }}>₹{Math.round(metrics.netSales || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      {/* Interactive Donut Graph & Detailed Metrics Layout */}
                      {(() => {
                        const totalSales = metrics.grossSales || 0;
                        const methods = [
                          {
                            id: 'cash',
                            name: isHindi ? 'कैश (रोकड़)' : 'Cash in Register',
                            shortName: 'Cash',
                            amt: metrics.paymentBreakdown?.Cash || 0,
                            orders: metrics.paymentCounts?.Cash || 0,
                            color: '#10b981',
                            bgLight: '#ecfdf5',
                            Icon: Banknote
                          },
                          {
                            id: 'upi',
                            name: isHindi ? 'यूपीआई / ऑनलाइन' : 'UPI / GPay / QR',
                            shortName: 'UPI / QR',
                            amt: metrics.paymentBreakdown?.UPI || 0,
                            orders: metrics.paymentCounts?.UPI || 0,
                            color: '#3b82f6',
                            bgLight: '#eff6ff',
                            Icon: Smartphone
                          },
                          {
                            id: 'card',
                            name: isHindi ? 'कार्ड (डेबिट/क्रेडिट)' : 'Debit / Credit Card',
                            shortName: 'Card',
                            amt: metrics.paymentBreakdown?.Card || 0,
                            orders: metrics.paymentCounts?.Card || 0,
                            color: '#8b5cf6',
                            bgLight: '#f5f3ff',
                            Icon: CreditCard
                          },
                          {
                            id: 'khata',
                            name: isHindi ? 'खाता (उधार लेजर)' : 'Khata / Borrow Credit',
                            shortName: 'Khata',
                            amt: metrics.paymentBreakdown?.Khata || 0,
                            orders: metrics.paymentCounts?.Khata || 0,
                            color: '#f59e0b',
                            bgLight: '#fffbeb',
                            Icon: BookOpen
                          }
                        ];

                        // Compute SVG donut arcs
                        const radius = 54;
                        const circumference = 2 * Math.PI * radius; // ~339.29
                        let accumulatedPct = 0;

                        return (
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'minmax(220px, 260px) 1fr',
                            gap: '1.25rem',
                            alignItems: 'stretch'
                          }}>
                            {/* 1. Donut Graph Left Panel */}
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: '#f8fafc',
                              borderRadius: '14px',
                              border: '1px solid #f1f5f9',
                              padding: '1.25rem 1rem',
                              position: 'relative'
                            }}>
                              <div style={{ position: 'relative', width: '150px', height: '150px' }}>
                                <svg width="150" height="150" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
                                  {/* Base track ring */}
                                  <circle
                                    cx="70"
                                    cy="70"
                                    r={radius}
                                    fill="transparent"
                                    stroke="#e2e8f0"
                                    strokeWidth="14"
                                  />

                                  {/* Data segment rings */}
                                  {totalSales > 0 ? (
                                    methods.map((m) => {
                                      if (m.amt <= 0) return null;
                                      const pct = m.amt / totalSales;
                                      const strokeDasharray = `${pct * circumference} ${circumference}`;
                                      const strokeDashoffset = -(accumulatedPct * circumference);
                                      accumulatedPct += pct;

                                      return (
                                        <circle
                                          key={m.id}
                                          cx="70"
                                          cy="70"
                                          r={radius}
                                          fill="transparent"
                                          stroke={m.color}
                                          strokeWidth="14"
                                          strokeDasharray={strokeDasharray}
                                          strokeDashoffset={strokeDashoffset}
                                          strokeLinecap="round"
                                          style={{ transition: 'stroke-dasharray 0.5s ease, stroke-dashoffset 0.5s ease' }}
                                        />
                                      );
                                    })
                                  ) : (
                                    <circle
                                      cx="70"
                                      cy="70"
                                      r={radius}
                                      fill="transparent"
                                      stroke="#cbd5e1"
                                      strokeWidth="14"
                                      strokeDasharray="4 6"
                                    />
                                  )}
                                </svg>

                                {/* Center Data Display */}
                                <div style={{
                                  position: 'absolute',
                                  inset: 0,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyCenter: 'center',
                                  justifyContent: 'center',
                                  textAlign: 'center',
                                  pointerEvents: 'none'
                                }}>
                                  <span style={{ fontSize: '0.66rem', fontWeight: 500, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    {isHindi ? 'शुद्ध बिक्री (इन-हैंड)' : 'NET SALES'}
                                  </span>
                                  <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                                    ₹{Math.round(totalSales).toLocaleString('en-IN')}
                                  </span>
                                  <span style={{ fontSize: '0.62rem', color: '#16a34a', fontWeight: 500, marginTop: '2px' }}>
                                    Excl. GST & Taxes
                                  </span>
                                </div>
                              </div>

                              {/* Mini indicator chips below donut */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginTop: '12px' }}>
                                {methods.map(m => {
                                  const pct = totalSales > 0 ? Math.round((m.amt / totalSales) * 100) : 0;
                                  return (
                                    <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#475569', fontWeight: 500 }}>
                                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: m.color }} />
                                      <span>{m.shortName}: <span style={{ fontWeight: 600 }}>{pct}%</span></span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* 2. Detailed Method Tiles Right Panel (Balanced 2x2 Grid) */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: '10px'
                            }}>
                              {methods.map(m => {
                                const pct = totalSales > 0 ? Math.round((m.amt / totalSales) * 100) : 0;
                                const IconComponent = m.Icon;

                                // Calculate method orders, paid, and unpaid counts & totals strictly from filtered dashboardOrders
                                const srcOrders = Array.isArray(dashboardOrders) ? dashboardOrders : [];
                                const matchingOrders = srcOrders.filter(o => {
                                  if (o.status === 'cancelled') return false;
                                  const rawM = String(o.paymentMethod || o.items?.find(it => it.itemPaymentMethod)?.itemPaymentMethod || '').toLowerCase();
                                  const isPaid = (o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid;

                                  if (m.id === 'upi') {
                                    return rawM.includes('upi') || rawM.includes('gpay') || rawM.includes('phonepe') || rawM.includes('paytm') || rawM.includes('qr') || rawM.includes('online');
                                  }
                                  if (m.id === 'card') {
                                    return rawM.includes('card') || rawM.includes('debit') || rawM.includes('credit');
                                  }
                                  if (m.id === 'khata') {
                                    return rawM.includes('khata') || rawM.includes('borrow') || rawM.includes('ledger') || o.paymentStatus === 'khata';
                                  }
                                  // Default: cash
                                  return rawM.includes('cash') || (!rawM && isPaid);
                                });

                                const paidOrders = matchingOrders.filter(o => (o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid);
                                const unpaidOrders = matchingOrders.filter(o => !((o.paymentStatus || '').toLowerCase() === 'paid' || o.isPaid));
                                const paidAmt = paidOrders.reduce((sum, o) => sum + getOrderAmount(o), 0);
                                const unpaidAmt = unpaidOrders.reduce((sum, o) => sum + getOrderAmount(o), 0);

                                return activePaymentModal === m.id ? (
                                  <div
                                    key={m.id}
                                    style={{
                                      opacity: 0,
                                      pointerEvents: 'none',
                                      visibility: 'hidden',
                                      minHeight: '110px'
                                    }}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <motion.div
                                    key={m.id}
                                    layoutId={`payment-card-${m.id}`}
                                    onClick={() => {
                                      setActivePaymentModal(m.id);
                                      setPaymentModalStatusTab('all');
                                      setPaymentModalSearch('');
                                      setSelectedPaymentOrder(null);
                                    }}
                                    whileHover={{ scale: 1.015, y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}
                                    whileTap={{ scale: 0.985 }}
                                    style={{
                                      background: '#ffffff',
                                      border: '1px solid #e2e8f0',
                                      borderRadius: '12px',
                                      padding: '12px 14px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '7px',
                                      cursor: 'pointer',
                                      transition: 'box-shadow 0.15s ease',
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                                      position: 'relative'
                                    }}
                                    title={`Click to view and audit ${m.name} orders`}
                                  >
                                    {/* Top Row: Icon + Name + Percentage Badge */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{
                                          background: m.bgLight,
                                          color: m.color,
                                          width: '28px',
                                          height: '28px',
                                          borderRadius: '8px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center'
                                        }}>
                                          <IconComponent size={15} />
                                        </div>
                                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1e293b' }}>
                                          {m.name}
                                        </span>
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span style={{
                                          fontSize: '0.72rem',
                                          fontWeight: 600,
                                          background: m.bgLight,
                                          color: m.color,
                                          padding: '2px 8px',
                                          borderRadius: '10px'
                                        }}>
                                          {pct}%
                                        </span>
                                        <ArrowUpRight size={13} color="#94a3b8" />
                                      </div>
                                    </div>

                                    {/* Middle Row: Amount & Total Orders */}
                                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '1px' }}>
                                      <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                                        ₹{m.amt.toLocaleString('en-IN')}
                                      </span>
                                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500 }}>
                                        {matchingOrders.length} {matchingOrders.length === 1 ? 'order' : 'orders'}
                                      </span>
                                    </div>

                                    {/* Paid and Unpaid Breakdown Badges (Directly addressing "show here paid and updaid") */}
                                    <div style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      background: '#f8fafc',
                                      borderRadius: '6px',
                                      padding: '3px 8px',
                                      fontSize: '0.71rem',
                                      fontWeight: 600
                                    }}>
                                      <span style={{ color: '#15803d', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        <CheckCircle2 size={10} color="#15803d" />
                                        {paidOrders.length} Paid {paidOrders.length > 0 ? `(₹${Math.round(paidAmt).toLocaleString('en-IN')})` : ''}
                                      </span>
                                      <span style={{ color: unpaidOrders.length > 0 ? '#b91c1c' : '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        <Clock size={10} color={unpaidOrders.length > 0 ? '#b91c1c' : '#94a3b8'} />
                                        {unpaidOrders.length} Unpaid {unpaidOrders.length > 0 ? `(₹${Math.round(unpaidAmt).toLocaleString('en-IN')})` : ''}
                                      </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div style={{ height: '5px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                      <div
                                        style={{
                                          width: `${pct}%`,
                                          height: '100%',
                                          background: m.color,
                                          borderRadius: '4px',
                                          transition: 'width 0.4s ease'
                                        }}
                                      />
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 7. OPERATIONAL CHECKLIST & POPULAR MENU PERFORMERS */}
                    <div className={styles.dashBottomGridModern}>
                      {/* Left: Operational Checklist */}
                      <div className={styles.opsChecklistCard}>
                        <div className={styles.opsHeaderRow}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <CheckCircle2 size={18} color="#4f46e5" />
                            <h3>{isHindi ? 'दैनिक परिचालन चेकलिस्ट' : 'Daily Operational Checklist'}</h3>
                          </div>
                          <span className={styles.opsProgressPill}>
                            {checklist.filter(c => c.done).length} / {checklist.length} {isHindi ? 'पूर्ण' : 'Completed'} (Max 3)
                          </span>
                        </div>

                        <div className={styles.opsProgressBarTrack}>
                          <div
                            className={styles.opsProgressBarFill}
                            style={{
                              width: `${(checklist.filter(c => c.done).length / (checklist.length || 1)) * 100}%`
                            }}
                          />
                        </div>

                        <div className={styles.opsCheckList}>
                          {checklist.map(item => (
                            <div
                              key={item.id}
                              onClick={() => handleToggleChecklist(item.id)}
                              className={`${styles.opsItemRow} ${item.done ? styles.opsItemRowDone : ''}`}
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                            >
                              <div className={styles.opsItemLeft} style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                                <div className={`${styles.opsCheckbox} ${item.done ? styles.opsCheckboxChecked : ''}`}>
                                  {item.done && <Check size={12} />}
                                </div>
                                <span className={`${styles.opsItemText} ${item.done ? styles.opsItemTextDone : ''}`} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {item.text}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                <span className={styles.opsItemTime}>{item.time}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteChecklistItem(item.id);
                                  }}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#94a3b8',
                                    cursor: 'pointer',
                                    padding: '2px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    borderRadius: '4px'
                                  }}
                                  onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; }}
                                  title="Delete task"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <form onSubmit={handleAddChecklistItem} className={styles.opsAddForm}>
                          <input
                            type="text"
                            placeholder={checklist.length >= 3 ? (isHindi ? "अधिकतम 3 कार्य सीमा पूरी हो गई" : "Max 3 tasks reached (delete to add)") : (isHindi ? "नया कार्य जोड़ें..." : "Add quick operational task...")}
                            value={newChecklistText}
                            disabled={checklist.length >= 3}
                            onChange={(e) => setNewChecklistText(e.target.value)}
                            className={styles.opsInput}
                            style={checklist.length >= 3 ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
                          />
                          <button
                            type="submit"
                            disabled={checklist.length >= 3}
                            className={styles.opsAddBtn}
                            style={checklist.length >= 3 ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                          >
                            {isHindi ? 'जोड़ें' : 'Add'}
                          </button>
                        </form>
                      </div>

                      {/* Right: Top Selling Items & Category Share */}
                      <div className={styles.topSellingCard}>
                        <div className={styles.opsHeaderRow}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Flame size={18} color="#e11d48" />
                            <h3>{isHindi ? 'सबसे लोकप्रिय व्यंजन' : 'Popular Menu Performers'}</h3>
                          </div>
                        </div>

                        <div className={styles.topSellingList}>
                          {metrics.topSellingItems?.map((it, idx) => {
                            const totalRev = metrics.grossSales || 1;
                            const pct = Math.min(100, Math.round((it.revenue / totalRev) * 100)) || (40 - idx * 8);

                            return (
                              <div key={idx} className={styles.topDishRow}>
                                <div className={`${styles.dishRankCircle} ${idx === 0 ? styles.dishRankTop : ''}`}>
                                  #{idx + 1}
                                </div>
                                <div className={styles.dishInfoBlock}>
                                  <span className={styles.dishName}>{it.name}</span>
                                  <span className={styles.dishMeta}>{it.count} units sold</span>
                                </div>
                                <div className={styles.dishBarWrap}>
                                  <div className={styles.dishBarFill} style={{ width: `${pct}%` }} />
                                </div>
                                <div className={styles.dishRevenue}>
                                  ₹{Math.round(it.revenue).toLocaleString('en-IN')}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 8. REAL-DATA LIVE FLOOR & TABLE MATRIX (Dine-in Only - Hidden in Starter Plan) */}
                    {!isCounterBillingOnly && hasTableSuite && (() => {
                      const occupiedTables = tables.filter(t => getActiveOrdersForTable(t).length > 0);
                      const availableTables = tables.filter(t => getActiveOrdersForTable(t).length === 0);
                      const billReadyTables = tables.filter(t => {
                        const tableOrds = getActiveOrdersForTable(t);
                        return tableOrds.length > 0 && tableOrds.every(o => o.paymentStatus === 'paid' || o.status === 'served');
                      });

                      let displayTables = tables;
                      if (tableFilterTab === 'occupied') displayTables = occupiedTables;
                      else if (tableFilterTab === 'available') displayTables = availableTables;
                      else if (tableFilterTab === 'bill') displayTables = billReadyTables;

                      // Sort serial-wise naturally (Table 1, Table 2, Table 3... Table 10, Table 11)
                      const sortedDisplayTables = [...displayTables].sort((a, b) => {
                        return String(a.tableNumber || '').localeCompare(String(b.tableNumber || ''), undefined, { numeric: true, sensitivity: 'base' });
                      });

                      // Responsive grid: 5-5 (10 slots) on big screen, 4-4 (8 slots) on small/medium screen
                      const maxSlots = isLargeScreen ? 10 : 8;
                      const previewLimit = maxSlots - 1;
                      const hasMoreTables = sortedDisplayTables.length > maxSlots;
                      const previewTables = hasMoreTables ? sortedDisplayTables.slice(0, previewLimit) : sortedDisplayTables.slice(0, maxSlots);
                      const remainingCount = sortedDisplayTables.length - previewLimit;

                      const occupancyRate = tables.length > 0 ? Math.round((occupiedTables.length / tables.length) * 100) : 0;

                      return (
                        <div className={styles.floorMatrixCard}>
                          {/* Matrix Header Row */}
                          <div className={styles.floorHeaderRow}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Grid size={19} color="#4f46e5" />
                                <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                                  {isHindi ? 'लाइव डाइनिंग फ्लोर एवं टेबल स्थिति' : 'Live Dining Floor & Table Matrix'}
                                </h3>
                              </div>

                              <span style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '3px 10px',
                                borderRadius: '100px',
                                background: occupancyRate > 60 ? '#fef2f2' : occupancyRate > 0 ? '#fffbeb' : '#ecfdf5',
                                color: occupancyRate > 60 ? '#b91c1c' : occupancyRate > 0 ? '#b45309' : '#047857',
                                border: '1px solid currentColor'
                              }}>
                                {isHindi ? `${occupancyRate}% भरी हुई (${occupiedTables.length}/${tables.length} टेबल सक्रिय)` : `${occupancyRate}% Occupied (${occupiedTables.length}/${tables.length} Tables Active)`}
                              </span>
                            </div>

                            {/* Filter Tabs & Quick Action */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '10px', gap: '2px' }}>
                                <button
                                  type="button"
                                  onClick={() => setTableFilterTab('all')}
                                  style={{
                                    border: 'none',
                                    background: tableFilterTab === 'all' ? '#ffffff' : 'transparent',
                                    color: tableFilterTab === 'all' ? '#0f172a' : '#64748b',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    padding: '4px 10px',
                                    borderRadius: '7px',
                                    cursor: 'pointer',
                                    boxShadow: tableFilterTab === 'all' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                  }}
                                >
                                  {isHindi ? `सभी (${tables.length})` : `All (${tables.length})`}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTableFilterTab('available')}
                                  style={{
                                    border: 'none',
                                    background: tableFilterTab === 'available' ? '#ffffff' : 'transparent',
                                    color: tableFilterTab === 'available' ? '#059669' : '#64748b',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    padding: '4px 10px',
                                    borderRadius: '7px',
                                    cursor: 'pointer',
                                    boxShadow: tableFilterTab === 'available' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                  }}
                                >
                                  {isHindi ? `खाली (${availableTables.length})` : `Free (${availableTables.length})`}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTableFilterTab('occupied')}
                                  style={{
                                    border: 'none',
                                    background: tableFilterTab === 'occupied' ? '#ffffff' : 'transparent',
                                    color: tableFilterTab === 'occupied' ? '#d97706' : '#64748b',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    padding: '4px 10px',
                                    borderRadius: '7px',
                                    cursor: 'pointer',
                                    boxShadow: tableFilterTab === 'occupied' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                  }}
                                >
                                  {isHindi ? `व्यस्त (${occupiedTables.length})` : `Busy (${occupiedTables.length})`}
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setPosSelectedTable(null);
                                  handleTabChange('pos');
                                }}
                                style={{
                                  border: 'none',
                                  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                                  color: '#ffffff',
                                  fontWeight: 600,
                                  fontSize: '11px',
                                  padding: '6px 14px',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)'
                                }}
                              >
                                <Grid size={13} /> {isHindi ? 'पीओएस बिलिंग व फ्लोर प्लान →' : 'POS Terminal & Floor Plan →'}
                              </button>
                            </div>
                          </div>

                          {/* Dynamic Grid of Real Tables (Petpooja Style: 3 Clean Colors) */}
                          {tables.length === 0 ? (
                            <TableMatrixSkeleton count={isLargeScreen ? 10 : 8} />
                          ) : (
                            <div className={styles.tableGridContainer}>
                              {previewTables.map((tbl, tblIdx) => {
                                const tableOrders = getActiveOrdersForTable(tbl);
                                const isOccupied = tableOrders.length > 0;
                                const isServed = isOccupied && tableOrders.every(o => o.paymentStatus === 'paid' || o.status === 'served');
                                const firstOrder = tableOrders[0];
                                const formatTableElapsed = (createdAt) => {
                                  if (!createdAt) return '5 Min';
                                  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000));
                                  const d = Math.floor(diffSec / 86400);
                                  const h = Math.floor((diffSec % 86400) / 3600);
                                  const m = Math.floor((diffSec % 3600) / 60);
                                  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
                                  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
                                  return `${Math.max(1, m)} Min`;
                                };
                                const elapsedMins = formatTableElapsed(firstOrder?.createdAt);

                                const totalSum = tableOrders.reduce((s, o) => s + (Number(o.total || o.totalAmount) || 0), 0);
                                const orderTotal = Math.round(totalSum * 100) / 100;
                                const rawCustName = firstOrder?.customerDetails?.name || firstOrder?.customerName || '';

                                // 1. FREE / EMPTY CARD
                                if (!isOccupied) {
                                  return (
                                    <motion.div
                                      key={tbl._id || tbl.tableNumber}
                                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{ duration: 0.22, delay: Math.min(tblIdx * 0.035, 0.3) }}
                                      onClick={() => {
                                        setPosSelectedTable(tbl.tableNumber);
                                        navigate(`/admin/pos?table=${encodeURIComponent(tbl.tableNumber)}`);
                                      }}
                                      style={{
                                        position: 'relative',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        minHeight: '100px',
                                        padding: '10px 12px',
                                        borderRadius: '12px',
                                        border: '1.5px dashed #cbd5e1',
                                        background: '#ffffff',
                                        cursor: 'pointer',
                                        textAlign: 'center',
                                        transition: 'all 0.15s ease'
                                      }}
                                      title={`${formatTableBadge(tbl.tableNumber)} - Clean & Ready. Click to take order.`}
                                    >
                                      <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 600 }}>{tbl.seatingCapacity || 4} Seats</span>
                                      <span style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1e293b', margin: '4px 0' }}>
                                        {formatTableBadge(tbl.tableNumber)}
                                      </span>
                                      <span style={{ fontSize: '10.5px', color: '#10b981', fontWeight: 600 }}>+ Take Order</span>
                                    </motion.div>
                                  );
                                }

                                // 2. PAID / SERVED CARD (Soft Green)
                                if (isServed) {
                                  return (
                                    <motion.div
                                      key={tbl._id || tbl.tableNumber}
                                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{ duration: 0.22, delay: Math.min(tblIdx * 0.035, 0.3) }}
                                      onClick={() => {
                                        setPosSelectedTable(tbl.tableNumber);
                                        navigate(`/admin/pos?table=${encodeURIComponent(tbl.tableNumber)}`);
                                      }}
                                      style={{
                                        position: 'relative',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        minHeight: '100px',
                                        padding: '10px 12px',
                                        borderRadius: '12px',
                                        border: '1.5px solid #10b981',
                                        background: '#ecfdf5',
                                        color: '#065f46',
                                        cursor: 'pointer',
                                        textAlign: 'center',
                                        boxShadow: '0 2px 6px rgba(16, 185, 129, 0.12)'
                                      }}
                                      title={`${formatTableBadge(tbl.tableNumber)} - All Orders Served/Paid. Click to open POS.`}
                                    >
                                      <div style={{ fontSize: '10px', fontWeight: 600, color: '#047857' }}>
                                        ✓ {elapsedMins}
                                      </div>
                                      <span style={{ fontSize: '1rem', fontWeight: 600, color: '#065f46', margin: '2px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {getCustomerFirstName(rawCustName, formatTableBadge(tbl.tableNumber))}
                                      </span>
                                      {getCustomerFirstName(rawCustName) && (
                                        <span style={{ fontSize: '10px', color: '#047857', fontWeight: 600 }}>
                                          {formatTableBadge(tbl.tableNumber)}
                                        </span>
                                      )}
                                      <strong style={{ fontSize: '12.5px', fontWeight: 600, color: '#047857' }}>₹{orderTotal.toLocaleString('en-IN')}</strong>
                                    </motion.div>
                                  );
                                }

                                // 3. OCCUPIED / RUNNING CARD (Orange / Warm Amber)
                                return (
                                  <motion.div
                                    key={tbl._id || tbl.tableNumber}
                                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{ duration: 0.22, delay: Math.min(tblIdx * 0.035, 0.3) }}
                                    onClick={() => {
                                      setPosSelectedTable(tbl.tableNumber);
                                      navigate(`/admin/pos?table=${encodeURIComponent(tbl.tableNumber)}`);
                                    }}
                                    style={{
                                      position: 'relative',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      justifyContent: 'space-between',
                                      minHeight: '100px',
                                      padding: '10px 12px',
                                      borderRadius: '12px',
                                      border: '1.5px solid #f59e0b',
                                      background: '#fef3c7',
                                      color: '#78350f',
                                      cursor: 'pointer',
                                      textAlign: 'center',
                                      boxShadow: '0 2px 6px rgba(245, 158, 11, 0.12)'
                                    }}
                                    title={`${formatTableBadge(tbl.tableNumber)} - Running Order ₹${orderTotal}. Click to open POS.`}
                                  >
                                    <div style={{ fontSize: '10px', fontWeight: 600, color: '#92400e' }}>
                                      ⏱️ {elapsedMins}
                                    </div>
                                    <span style={{ fontSize: '1rem', fontWeight: 600, color: '#78350f', margin: '2px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {getCustomerFirstName(rawCustName, formatTableBadge(tbl.tableNumber))}
                                    </span>
                                    {getCustomerFirstName(rawCustName) && (
                                      <span style={{ fontSize: '10px', color: '#92400e', fontWeight: 600 }}>
                                        {formatTableBadge(tbl.tableNumber)}
                                      </span>
                                    )}
                                    <strong style={{ fontSize: '12.5px', fontWeight: 600, color: '#92400e' }}>₹{orderTotal.toLocaleString('en-IN')}</strong>
                                  </motion.div>
                                );
                              })}

                              {/* 8th Position "View More" Interactive Card */}
                              {hasMoreTables && (
                                <div
                                  onClick={() => {
                                    setPosSelectedTable(null);
                                    handleTabChange('pos');
                                  }}
                                  style={{
                                    background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
                                    borderRadius: '12px',
                                    border: '1.5px dashed #3b82f6',
                                    padding: '10px 12px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    minHeight: '100px',
                                    transition: 'all 0.2s ease'
                                  }}
                                  title="Click to view all tables in POS Terminal"
                                >
                                  <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#0f172a' }}>
                                    +{remainingCount} More
                                  </span>
                                  <span style={{ fontSize: '10.5px', color: '#2563eb', fontWeight: 600, marginTop: 3 }}>
                                    Open POS Floor →
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {displayTables.length === 0 && tables.length > 0 && (
                            <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '13px' }}>
                              No tables found matching the filter "{tableFilterTab}".
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* REAL TABLE ORDER DETAILS & BILL SETTLE MODAL (Dine-in Only - Hidden in Starter Plan) */}
                    <AnimatePresence>
                      {!isCounterBillingOnly && hasTableSuite && selectedTableModal && (
                        <div style={{
                          position: 'fixed',
                          inset: 0,
                          background: 'rgba(15, 23, 42, 0.65)',
                          backdropFilter: 'blur(4px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 9999,
                          padding: '1rem'
                        }} onClick={() => setSelectedTableModal(null)}>
                          <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              background: '#ffffff',
                              borderRadius: '20px',
                              padding: '1.75rem',
                              width: '100%',
                              maxWidth: '480px',
                              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                              maxHeight: '90vh',
                              overflowY: 'auto'
                            }}
                          >
                            {/* Modal Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                              <div>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                                  Table {selectedTableModal.table?.tableNumber} • Active Order
                                </h3>
                                <span style={{ fontSize: '12px', color: '#64748b' }}>
                                  Order #{selectedTableModal.activeOrder?.orderNumber || selectedTableModal.activeOrder?._id?.slice(-5)} • {selectedTableModal.table?.seatingCapacity || 4} Guests
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedTableModal(null)}
                                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}
                              >
                                <X size={18} />
                              </button>
                            </div>

                            {/* Order Status Ribbon */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: '#f8fafc',
                              padding: '10px 14px',
                              borderRadius: '12px',
                              border: '1px solid #e2e8f0',
                              marginBottom: '1rem'
                            }}>
                              <span style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Current Kitchen Status:</span>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOrderStatus(selectedTableModal.activeOrder?._id, 'preparing')}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #fde68a',
                                    background: selectedTableModal.activeOrder?.status === 'preparing' ? '#f59e0b' : '#fffbeb',
                                    color: selectedTableModal.activeOrder?.status === 'preparing' ? '#ffffff' : '#b45309',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Cooking
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOrderStatus(selectedTableModal.activeOrder?._id, 'ready')}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #a7f3d0',
                                    background: selectedTableModal.activeOrder?.status === 'ready' ? '#10b981' : '#ecfdf5',
                                    color: selectedTableModal.activeOrder?.status === 'ready' ? '#ffffff' : '#047857',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Served
                                </button>
                              </div>
                            </div>

                            {/* Itemized Dish List */}
                            <div style={{ marginBottom: '1.25rem' }}>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                Itemized Dishes
                              </span>
                              <div style={{ marginTop: '8px', border: '1px solid #f1f5f9', borderRadius: '12px', overflow: 'hidden' }}>
                                {(selectedTableModal.activeOrder?.items || []).map((it, idx) => (
                                  <div
                                    key={idx}
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '10px 14px',
                                      background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                                      borderBottom: idx === (selectedTableModal.activeOrder?.items?.length - 1) ? 'none' : '1px solid #f1f5f9'
                                    }}
                                  >
                                    <div>
                                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', display: 'block' }}>
                                        {it.name || it.item?.name || 'Dish Item'}
                                      </span>
                                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                                        Qty: {it.quantity || 1} × ₹{Number(it.price || it.item?.price || 0)}
                                      </span>
                                    </div>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                                      ₹{Math.round((it.quantity || 1) * (Number(it.price || it.item?.price || 0)))}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Bill Total Summary */}
                            <div style={{
                              background: '#f8fafc',
                              borderRadius: '12px',
                              padding: '12px 16px',
                              border: '1px solid #e2e8f0',
                              marginBottom: '1.25rem'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', marginBottom: 4 }}>
                                <span>Subtotal</span>
                                <span>₹{Math.round(selectedTableModal.activeOrder?.subtotal || selectedTableModal.activeOrder?.total || 0)}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', marginBottom: 6 }}>
                                <span>Taxes & GST</span>
                                <span>₹{Math.round(selectedTableModal.activeOrder?.taxAmount || 0)}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 600, color: '#0f172a', borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>
                                <span>Total Payable</span>
                                <span style={{ color: '#4f46e5' }}>₹{Math.round(selectedTableModal.activeOrder?.total || 0)}</span>
                              </div>
                            </div>

                            {/* Quick Payment Mode Selector for Dine-in Settlement */}
                            {(selectedTableModal.activeOrder?.status === 'ready' || selectedTableModal.activeOrder?.status === 'served') && (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderRadius: '10px', marginBottom: '10px', border: '1px solid #e2e8f0' }}>
                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>Settlement Mode:</span>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => setTableModalPaymentMethod('UPI')}
                                    style={{
                                      padding: '5px 12px',
                                      borderRadius: '7px',
                                      border: tableModalPaymentMethod === 'UPI' ? '1.5px solid #ea580c' : '1px solid #cbd5e1',
                                      background: tableModalPaymentMethod === 'UPI' ? '#fff7ed' : '#ffffff',
                                      color: tableModalPaymentMethod === 'UPI' ? '#ea580c' : '#64748b',
                                      fontWeight: 800,
                                      fontSize: '12px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4
                                    }}
                                  >
                                    📱 UPI
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTableModalPaymentMethod('Cash')}
                                    style={{
                                      padding: '5px 12px',
                                      borderRadius: '7px',
                                      border: tableModalPaymentMethod === 'Cash' ? '1.5px solid #16a34a' : '1px solid #cbd5e1',
                                      background: tableModalPaymentMethod === 'Cash' ? '#f0fdf4' : '#ffffff',
                                      color: tableModalPaymentMethod === 'Cash' ? '#16a34a' : '#64748b',
                                      fontWeight: 800,
                                      fontSize: '12px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 4
                                    }}
                                  >
                                    💵 Cash
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Modal Action Buttons */}
                            <div style={{ display: 'flex', gap: 10 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  toast.success("KOT sent to kitchen printer");
                                  window.print();
                                }}
                                style={{
                                  flex: 1,
                                  padding: '11px',
                                  borderRadius: '10px',
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  color: '#334155',
                                  fontWeight: 700,
                                  fontSize: '13px',
                                  cursor: 'pointer'
                                }}
                              >
                                🖨️ Print Bill
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedTableModal.activeOrder) {
                                    openWhatsappBill(selectedTableModal.activeOrder, tenantInfo);
                                  }
                                }}
                                style={{
                                  padding: '11px 14px',
                                  borderRadius: '10px',
                                  border: '1px solid #16a34a',
                                  background: '#f0fdf4',
                                  color: '#16a34a',
                                  fontWeight: 700,
                                  fontSize: '13px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6
                                }}
                                title="Send Bill via WhatsApp"
                              >
                                <MessageSquare size={16} /> WhatsApp
                              </button>
                              {(selectedTableModal.activeOrder?.status === 'ready' || selectedTableModal.activeOrder?.status === 'served') ? (
                                <button
                                  type="button"
                                  disabled={isSettlingTable}
                                  onClick={() => handleSettleTable(selectedTableModal.table?.tableNumber, { paymentMethod: tableModalPaymentMethod })}
                                  style={{
                                    flex: 1.4,
                                    padding: '11px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: tableModalPaymentMethod === 'UPI' ? '#ea580c' : '#10b981',
                                    color: '#ffffff',
                                    fontWeight: 600,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    boxShadow: tableModalPaymentMethod === 'UPI' ? '0 4px 12px rgba(234, 88, 12, 0.3)' : '0 4px 12px rgba(16, 185, 129, 0.3)'
                                  }}
                                >
                                  {isSettlingTable ? 'Settling...' : `✓ Settle & Free (${tableModalPaymentMethod})`}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await handleUpdateOrderStatus(selectedTableModal.activeOrder?._id, 'ready');
                                  }}
                                  style={{
                                    flex: 1.4,
                                    padding: '11px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: '#3b82f6',
                                    color: '#ffffff',
                                    fontWeight: 600,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                                  }}
                                >
                                  🍽️ Mark as Served
                                </button>
                              )}
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 1.5. DINING FLOOR & TABLE OPERATIONS HUB                   */}
                {/* ========================================================= */}
                {activeTab === 'tables_hub' && (
                  <motion.div
                    key="tables_hub"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <TableOperationsHub
                      tables={tables}
                      orders={orders}
                      tenantInfo={tenantInfo}
                      tenantId={tenantId || user?.tenantId}
                      onSettleTable={handleSettleTable}
                      onUpdateOrderStatus={handleUpdateOrderStatus}
                      onOpenPOS={(tableNum) => {
                        handleTabChange('pos');
                        toast.success(`POS opened for Table ${tableNum}`);
                      }}
                      onRefresh={() => {
                        fetchTables();
                        fetchOrders();
                        toast.success("Live floor & orders refreshed");
                      }}
                      onAddTable={handleAddTableFromHub}
                      onDeleteTable={handleDeleteTableFromHub}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 2. LIVE ORDERS & KITCHEN DISPLAY SYSTEM (KDS)             */}
                {/* ========================================================= */}
                {activeTab === 'kds' && (
                  <motion.div
                    key="kds"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}
                  >
                    <KOTMonitor
                      orders={orders}
                      onUpdateStatus={handleStatusUpdate}
                      onDeleteOrder={handleDeleteOrder}
                      enableEstimatedPrepTime={tenantInfo?.settings?.enableEstimatedPrepTime || false}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 2.5 ALL ORDERS DIRECTORY & MANAGEMENT                     */}
                {/* ========================================================= */}
                {activeTab === 'orders' && (
                  <motion.div
                    key="orders"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}
                  >
                    <OrdersManagement
                      orders={orders}
                      onUpdateStatus={handleUpdateOrderStatus}
                      onNavigateTab={handleTabChange}
                      initialPaymentFilter={ordersInitialFilter}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 3. MENU MANAGEMENT & CATALOG                              */}
                {/* ========================================================= */}
                {activeTab === 'menu' && (
                  <motion.div
                    key="menu"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className={styles.menuManagementView}
                  >
                    {/* Top Action Header */}
                    <div className={styles.menuHeaderRow}>
                      <div>
                        <h2 className={styles.sectionHeading}>Menu Catalog</h2>
                      </div>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        {/* Menu Search Box */}
                        <div style={{
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          minWidth: '220px'
                        }}>
                          <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 10, pointerEvents: 'none' }} />
                          <input
                            type="text"
                            placeholder="Search menu dishes..."
                            value={menuSearchQuery}
                            onChange={(e) => {
                              setMenuSearchQuery(e.target.value);
                              setMenuPage(1);
                            }}
                            style={{
                              width: '100%',
                              padding: '7px 28px 7px 30px',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              fontSize: '12px',
                              outline: 'none',
                              color: '#0f172a'
                            }}
                          />
                          {menuSearchQuery && (
                            <button
                              type="button"
                              onClick={() => {
                                setMenuSearchQuery('');
                                setMenuPage(1);
                              }}
                              style={{
                                position: 'absolute',
                                right: 8,
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                color: '#94a3b8',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>

                        {/* Select All / Deselect All Button - Only visible when at least one item is checked */}
                        {selectedItemIds.length > 0 && filteredMenuItems.length > 0 && (
                          <button
                            type="button"
                            onClick={handleToggleSelectAll}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '7px 13px',
                              borderRadius: '8px',
                              border: isAllFilteredSelected ? '1px solid #4f46e5' : isSomeFilteredSelected ? '1px solid #818cf8' : '1px solid #cbd5e1',
                              background: isAllFilteredSelected ? '#eef2ff' : isSomeFilteredSelected ? '#f5f3ff' : '#ffffff',
                              color: isAllFilteredSelected || isSomeFilteredSelected ? '#4338ca' : '#475569',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              whiteSpace: 'nowrap'
                            }}
                            title={isAllFilteredSelected ? 'Deselect all visible dishes' : 'Select all visible dishes'}
                          >
                            {isAllFilteredSelected ? (
                              <CheckSquare size={14} color="#4f46e5" />
                            ) : (
                              <Square size={14} color="#64748b" />
                            )}
                            <span>
                              {isAllFilteredSelected
                                ? 'Deselect All'
                                : `Select All (${filteredMenuItems.length})`}
                            </span>
                          </button>
                        )}

                        {selectedItemIds.length > 0 && (
                          <button
                            type="button"
                            onClick={handleBulkDelete}
                            className={styles.bulkDeleteBtn}
                          >
                            <Trash2 size={16} /> Delete Selected ({selectedItemIds.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsImportModalOpen(true)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '7px 15px',
                            borderRadius: '8px',
                            border: '1px solid #c7d2fe',
                            background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                            color: '#4338ca',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            boxShadow: '0 1px 3px rgba(79, 70, 229, 0.08)'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#e0e7ff'; e.currentTarget.style.borderColor = '#a5b4fc'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)'; e.currentTarget.style.borderColor = '#c7d2fe'; }}
                        >
                          <Sparkles size={14} color="#4f46e5" /> AI Menu Scan
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenAddDrawer}
                          className={styles.addNewItemBtn}
                        >
                          <Plus size={16} /> Add New Dish
                        </button>
                      </div>
                    </div>

                    {/* Categories Bar (Arranged A-Z) */}
                    <div className={styles.categoriesPillRow}>
                      <button
                        type="button"
                        onClick={handleOpenAddCategoryModal}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 14px',
                          borderRadius: '100px',
                          border: '1.5px dashed #4f46e5',
                          background: '#eef2ff',
                          color: '#4f46e5',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          flexShrink: 0
                        }}
                        title="Add a new category"
                      >
                        <Plus size={14} /> Add Category
                      </button>
                      {sortedCategories.map((cat) => {
                        const IconComp = getCategoryIconComponent(cat);
                        const isActive = selectedCategory === cat.id;
                        const count = cat.id === 'all'
                          ? items.length
                          : items.filter(i => itemMatchesCategory(i, cat.id, categories)).length;

                        return (
                          <div
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`${styles.categoryPillWrap} ${isActive ? styles.categoryPillWrapActive : ''}`}
                            style={{ cursor: 'pointer', ...(cat.id === 'all' ? { paddingRight: '0.85rem' } : {}) }}
                          >
                            <div className={styles.categoryPillMain}>
                              <IconComp size={15} />
                              <span>{cat.name}</span>
                              {isMenuLoading && items.length === 0 ? (
                                <span
                                  className={`${styles.catCountBadge} ${skeletonStyles.shimmer}`}
                                  style={{ minWidth: 16, height: 14, color: 'transparent', display: 'inline-block' }}
                                >
                                  &nbsp;
                                </span>
                              ) : (
                                <span className={styles.catCountBadge}>{count}</span>
                              )}
                            </div>
                            {cat.id !== 'all' && (
                              <div className={styles.catActionGroup}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenEditCategoryModal(cat, e);
                                  }}
                                  title={`Edit "${cat.name}" category`}
                                  className={`${styles.catActionBtn} ${styles.catEditBtn} ${isActive ? styles.catActionBtnActive : ''}`}
                                >
                                  <Edit3 size={11} strokeWidth={2.2} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteCategory(cat.id, e);
                                  }}
                                  title={`Delete "${cat.name}" category`}
                                  className={`${styles.catActionBtn} ${styles.catDeleteBtn} ${isActive ? styles.catDeleteBtnActive : ''}`}
                                >
                                  <Trash2 size={11} strokeWidth={2.2} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Items Grid or Skeleton Loader */}
                    {isMenuLoading ? (
                      <DishGridSkeleton count={10} gridClassName={styles.menuItemsGrid} />
                    ) : filteredMenuItems.length > 0 ? (
                      <div className={styles.menuItemsGrid}>
                        {filteredMenuItems.map((item, index) => {
                          const isSelected = selectedItemIds.includes(item._id);
                          const discount = item.discount || {};
                          const hasDiscount = Boolean(discount.isDiscounted && discount.value > 0);

                          let discountedPrice = item.price;
                          if (hasDiscount) {
                            if (discount.type === 'percentage') {
                              discountedPrice = Math.max(0, Math.round(item.price * (1 - discount.value / 100)));
                            } else {
                              discountedPrice = Math.max(0, item.price - discount.value);
                            }
                          }

                          return (
                            <motion.div
                              key={item._id}
                              initial={{ opacity: 0, y: 15, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ duration: 0.25, delay: Math.min(index * 0.035, 0.35), ease: [0.22, 1, 0.36, 1] }}
                              whileHover={{ y: -4 }}
                              className={`${styles.dishCard} ${!item.available ? styles.dishOutOfStock : ''}`}
                            >
                              <div className={styles.dishImageWrap}>
                                <img
                                  src={getValidFoodImage(item)}
                                  alt={item.name}
                                  className={styles.dishImage}
                                  loading="lazy"
                                />
                                <div className={styles.dishImageOverlay}>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSelectItem(item._id)}
                                    className={styles.selectCheckboxBtn}
                                  >
                                    {isSelected ? <CheckSquare size={18} color="#4f46e5" /> : <Square size={18} color="#ffffff" />}
                                  </button>
                                  <div className={styles.dishBadges}>
                                    <VegNonVegBadge isVeg={item.isVeg} size={15} />
                                    {hasDiscount && (
                                      <span style={{
                                        background: '#ef4444',
                                        color: '#ffffff',
                                        fontSize: '10px',
                                        fontWeight: 600,
                                        padding: '3px 8px',
                                        borderRadius: '100px',
                                        letterSpacing: '0.04em'
                                      }}>
                                        {discount.type === 'percentage' ? `${discount.value}% OFF` : `₹${discount.value} OFF`}
                                      </span>
                                    )}
                                    {!item.available && (
                                      <span className={styles.soldOutPill}>OUT OF STOCK</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className={styles.dishBody}>
                                <div className={styles.dishTitleRow}>
                                  <h4 className={styles.dishName}>{item.name}</h4>
                                  <div style={{ textAlign: 'right' }}>
                                    {hasDiscount ? (
                                      <div>
                                        <span style={{ fontSize: '1.1rem', fontWeight: 600, color: '#16a34a' }}>₹{discountedPrice}</span>
                                        <span style={{ fontSize: '0.8rem', color: '#94a3b8', textDecoration: 'line-through', marginLeft: '6px' }}>₹{item.price}</span>
                                      </div>
                                    ) : (
                                      <div className={styles.dishPrice}>
                                        {item.variants && item.variants.length > 0 ? `From ₹${Math.min(...item.variants.map(v => Number(v.price) || item.price))}` : `₹${item.price}`}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div style={{ marginTop: '3px', marginBottom: '2px', display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                                  {(item.isOpenMenu || item.isPosOnly) && (
                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#86198f', background: '#fae8ff', padding: '1px 6px', borderRadius: '4px', border: '1px solid #f0abfc' }}>
                                      ⚡ Open Item (POS Only)
                                    </span>
                                  )}
                                  {/* NIGHT MENU BADGES COMMENTED OUT AS REQUESTED:
                              {item.shiftAvailability === 'night_only' && (
                                <span style={{ fontSize: '10px', fontWeight: 700, color: '#6b21a8', background: '#f3e8ff', padding: '1px 6px', borderRadius: '4px', border: '1px solid #d8b4fe' }}>
                                  🌙 Night Only
                                </span>
                              )}
                              {item.shiftAvailability === 'day_only' && (
                                <span style={{ fontSize: '10px', fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px', border: '1px solid #fde68a' }}>
                                  ☀️ Day Only
                                </span>
                              )}
                              {item.nightPrice && Number(item.nightPrice) > 0 && (
                                <span style={{ fontSize: '10px', fontWeight: 700, color: '#4338ca', background: '#e0e7ff', padding: '1px 6px', borderRadius: '4px', border: '1px solid #c7d2fe' }}>
                                  🌙 ₹{item.nightPrice} Night
                                </span>
                              )}
                              */}
                                  {item.category === 'uncategorized' && (
                                    <span style={{ fontSize: '10px', fontWeight: 600, color: '#b45309', background: '#fef3c7', padding: '1px 6px', borderRadius: '4px', border: '1px solid #fde68a' }}>
                                      ⚠️ Uncategorized
                                    </span>
                                  )}
                                  {item.variants && item.variants.length > 0 && (
                                    <span style={{ fontSize: '10px', fontWeight: 600, color: '#4f46e5', background: '#eef2ff', padding: '1px 6px', borderRadius: '4px', border: '1px solid #c7d2fe' }}>
                                      {item.variants.length} Sizes/Options
                                    </span>
                                  )}
                                </div>
                                <p className={styles.dishDescription}>{item.description}</p>

                                {/* Stock Toggle & Quick Actions */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #f1f5f9' }}>
                                  <div
                                    onClick={() => handleToggleItemAvailability(item)}
                                    style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}
                                    title={item.available ? "In Stock (Click to turn off)" : "Out of Stock (Click to turn on)"}
                                  >
                                    <div style={{
                                      width: 28,
                                      height: 16,
                                      borderRadius: 100,
                                      background: item.available ? '#10b981' : '#cbd5e1',
                                      position: 'relative',
                                      transition: 'background 0.2s ease'
                                    }}>
                                      <div style={{
                                        width: 12,
                                        height: 12,
                                        borderRadius: '50%',
                                        background: '#ffffff',
                                        position: 'absolute',
                                        top: 2,
                                        left: item.available ? 14 : 2,
                                        transition: 'left 0.2s ease',
                                        boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                                      }} />
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', gap: 6 }}>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditDrawer(item)}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '6px',
                                        border: '1px solid #e2e8f0',
                                        background: '#ffffff',
                                        color: '#334155',
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Edit3 size={12} /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmItem(item)}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '6px',
                                        border: '1px solid #fee2e2',
                                        background: '#fef2f2',
                                        color: '#ef4444',
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Trash2 size={12} /> Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '3.5rem 2rem', background: '#ffffff', borderRadius: '16px', border: '1px dashed #cbd5e1', marginTop: '1.5rem', display: "flex", justifyContent: "center", alignItems: "center", flexDirection: "column", gap: '1rem' }}>
                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0' }}>
                          <UtensilsCrossed size={28} color="#94a3b8" />
                        </div>
                        <div>
                          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>No dishes found</h4>
                          <p style={{ fontSize: '0.875rem', color: '#64748b', marginTop: 4, maxWidth: 440 }}>
                            {menuSearchQuery ? `No items match "${menuSearchQuery}"` : 'Your menu catalog is currently empty. Add dishes individually or scan a physical menu card to import all items automatically!'}
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                          <button
                            type="button"
                            onClick={() => setIsImportModalOpen(true)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '9px 18px',
                              borderRadius: '10px',
                              border: 'none',
                              background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
                              color: '#ffffff',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 4px 14px rgba(79, 70, 229, 0.25)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <Sparkles size={16} color="#ffffff" /> Import Menu (Image or PDF)
                          </button>
                          <button
                            type="button"
                            onClick={handleOpenAddDrawer}
                            className={styles.addNewItemBtn}
                          >
                            <Plus size={16} /> Add New Dish
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 4. POS BILLING TERMINAL                                   */}
                {/* ========================================================= */}
                {activeTab === 'pos' && (
                  <motion.div
                    key="pos"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}
                  >
                    <POSTerminal
                      tenantId={tenantId}
                      tenantInfo={tenantInfo}
                      hasTableSuite={hasTableSuite}
                      isCounterBillingOnly={isCounterBillingOnly}
                      categories={sortedCategories}
                      menuItems={items}
                      orders={orders}
                      initialTable={posSelectedTable}
                      isMainSidebarOpen={!sidebarCollapsed}
                      onRefreshTables={fetchTables}
                      onRefreshOrders={fetchOrders}
                      onOrderPlaced={(newOrd) => {
                        setPosSelectedTable(null);
                        if (newOrd?._refreshAll) {
                          if (newOrd.action === 'merge' && newOrd.primaryTable && newOrd.mergedTables) {
                            const primary = String(newOrd.primaryTable).replace(/^Table\s*/i, '').trim().toLowerCase();
                            const merged = (newOrd.mergedTables || []).map(t => String(t).replace(/^Table\s*/i, '').trim().toLowerCase());

                            // Optimistically reassign active orders of merged tables to primary table
                            setOrders(prev => prev.map(o => {
                              if (o.status === 'completed' || o.status === 'cancelled') return o;
                              const oTbl = String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (merged.includes(oTbl)) {
                                return {
                                  ...o,
                                  tableNumber: newOrd.primaryTable,
                                  table: newOrd.primaryTable,
                                  mergedInto: newOrd.primaryTable,
                                  originalTable: o.originalTable || o.tableNumber || o.table
                                };
                              }
                              return o;
                            }));

                            // Optimistically update tables in AdminPanel
                            setTables(prev => prev.map(t => {
                              const tNum = String(t.tableNumber || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (tNum === primary) {
                                const curr = Array.isArray(t.mergedWith) ? t.mergedWith : [];
                                return {
                                  ...t,
                                  mergedWith: Array.from(new Set([...curr, ...(newOrd.mergedTables || [])]))
                                };
                              }
                              if (merged.includes(tNum)) {
                                return {
                                  ...t,
                                  status: 'available',
                                  mergedInto: null,
                                  mergedAt: null,
                                  currentOrder: null
                                };
                              }
                              return t;
                            }));
                          } else if (newOrd.action === 'demerge' && newOrd.demergedTable) {
                            const demerged = String(newOrd.demergedTable).replace(/^Table\s*/i, '').trim().toLowerCase();
                            setOrders(prev => prev.map(o => {
                              if (o.status === 'completed' || o.status === 'cancelled') return o;
                              const orig = String(o.originalTable || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (orig === demerged) {
                                return {
                                  ...o,
                                  tableNumber: newOrd.demergedTable,
                                  table: newOrd.demergedTable,
                                  mergedInto: null
                                };
                              }
                              return o;
                            }));
                            setTables(prev => prev.map(t => {
                              const tNum = String(t.tableNumber || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (tNum === demerged) {
                                return { ...t, status: 'available', mergedInto: null, mergedAt: null };
                              }
                              return {
                                ...t,
                                mergedWith: Array.isArray(t.mergedWith) ? t.mergedWith.filter(m => String(m).replace(/^Table\s*/i, '').trim().toLowerCase() !== demerged) : []
                              };
                            }));
                          } else if (newOrd.action === 'move' && newOrd.sourceTable && newOrd.targetTable) {
                            const src = String(newOrd.sourceTable).replace(/^Table\s*/i, '').trim().toLowerCase();
                            const tgt = String(newOrd.targetTable).replace(/^Table\s*/i, '').trim().toLowerCase();
                            setOrders(prev => prev.map(o => {
                              if (o.status === 'completed' || o.status === 'cancelled') return o;
                              const oTbl = String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (oTbl === src) {
                                return {
                                  ...o,
                                  tableNumber: newOrd.targetTable,
                                  table: newOrd.targetTable,
                                  originalTable: o.originalTable || o.tableNumber || o.table
                                };
                              }
                              return o;
                            }));
                            setTables(prev => prev.map(t => {
                              const tNum = String(t.tableNumber || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (tNum === src) {
                                return { ...t, status: 'available', currentOrder: null, mergedInto: null };
                              }
                              if (tNum === tgt) {
                                return { ...t, status: 'occupied' };
                              }
                              return t;
                            }));
                          } else if (newOrd.status === 'completed' && newOrd.tableNumber) {
                            setOrders(prev => prev.map(o => {
                              const oTbl = String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              const targetTbl = String(newOrd.tableNumber).replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (oTbl === targetTbl) {
                                return { ...o, status: 'completed', paymentStatus: 'paid' };
                              }
                              return o;
                            }));
                          } else if (newOrd.status === 'billed' && newOrd.tableNumber) {
                            setOrders(prev => prev.map(o => {
                              const oTbl = String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                              const targetTbl = String(newOrd.tableNumber).replace(/^Table\s*/i, '').trim().toLowerCase();
                              if (oTbl === targetTbl) {
                                return {
                                  ...o,
                                  paymentStatus: 'paid',
                                  items: (o.items || []).map(it => ({ ...it, isPaid: true, itemStatus: 'served' }))
                                };
                              }
                              return o;
                            }));
                          }
                          fetchOrders();
                          fetchTables();
                          return;
                        }
                        setOrders(prev => {
                          const exists = prev.some(o => o._id === newOrd._id);
                          if (exists) {
                            return prev.map(o => o._id === newOrd._id ? newOrd : o);
                          }
                          return [newOrd, ...prev];
                        });
                        fetchOrders();
                        fetchTables();
                      }}
                      onOrderCreated={(newOrd) => {
                        setPosSelectedTable(null);
                        if (newOrd?._refreshAll && newOrd?.status === 'completed' && newOrd?.tableNumber) {
                          setOrders(prev => prev.map(o => {
                            const oTbl = String(o.tableNumber || o.table || '').replace(/^Table\s*/i, '').trim().toLowerCase();
                            const targetTbl = String(newOrd.tableNumber).replace(/^Table\s*/i, '').trim().toLowerCase();
                            if (oTbl === targetTbl) {
                              return { ...o, status: 'completed', paymentStatus: 'paid' };
                            }
                            return o;
                          }));
                        }
                        fetchOrders();
                        fetchTables();
                      }}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 6. CRM & LOYALTY                                          */}
                {/* ========================================================= */}
                {activeTab === 'crm' && (
                  <motion.div
                    key="crm"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
                  >
                    <CRMLoyalty orders={orders} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 7. DYNAMIC TABLE QR CODES MANAGER                         */}
                {/* ========================================================= */}
                {activeTab === 'qrcodes' && (
                  <motion.div
                    key="qrcodes"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <QRCodeComponent orders={orders} initialTables={tables} tenantInfo={tenantInfo} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 8. RESTAURANT SETTINGS                                    */}
                {/* ========================================================= */}
                {activeTab === 'settings' && (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <RestaurantSettings
                      tenantInfo={tenantInfo}
                      onSave={handleSaveTenantSettings}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 9. STAFF & ROLE-BASED ACCESS CONTROL (RBAC)               */}
                {/* ========================================================= */}
                {activeTab === 'staff' && (
                  <motion.div
                    key="staff"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <StaffManager />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 10. REVENUE & FINANCIAL REPORTS SUITE                     */}
                {/* ========================================================= */}
                {activeTab === 'reports' && (
                  <motion.div
                    key="reports"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ReportsSuite initialOrders={orders} tenantInfo={tenantInfo} menuItems={items} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 10B. SALES SUMMARY & DAY-END Z-REPORT MODULE              */}
                {/* ========================================================= */}
                {activeTab === 'sales-summary' && (
                  <motion.div
                    key="sales-summary"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SalesSummary initialOrders={orders} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 11A. CUSTOMER KHATA & BORROW (UDHARI) LEDGER              */}
                {/* ========================================================= */}
                {activeTab === 'khata' && (
                  <motion.div
                    key="khata"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <KhataLedger menuItems={items} tenantId={tenantId || tenantInfo?._id} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 11B. VENDOR / SUPPLIER KHATA (UDHARI) LEDGER              */}
                {/* ========================================================= */}
                {activeTab === 'vendor-khata' && (
                  <motion.div
                    key="vendor-khata"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <VendorKhataPage onNavigateToInventory={() => handleTabChange('inventory')} />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 12. INVENTORY & RECIPE BOM SUITE                          */}
                {/* ========================================================= */}
                {activeTab === 'inventory' && (
                  <motion.div
                    key="inventory"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <InventoryMasterHub
                      onNavigateToKhata={() => handleTabChange('vendor-khata')}
                      onNavigateToVendorKhata={() => handleTabChange('vendor-khata')}
                    />
                  </motion.div>
                )}

                {/* ========================================================= */}
                {/* 13. KITCHEN WASTAGE & SPOILAGE HUB                        */}
                {/* ========================================================= */}
                {activeTab === 'wastage' && (
                  <motion.div
                    key="wastage"
                    initial={{ opacity: 0, y: 14, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.995 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <WastageSpoilageHub />
                  </motion.div>
                )}

              </AnimatePresence>
            )}
          </main>
        </div>

        {/* DRAWER FOR ADDING / EDITING DISH */}
        {isDrawerOpen && (
          <div className={styles.drawerBackdrop} onClick={() => setIsDrawerOpen(false)}>
            <motion.div
              initial={{ x: 450, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 450, opacity: 0 }}
              className={styles.drawerContainer}
              onClick={(e) => e.stopPropagation()}
              style={{ width: '100%', maxWidth: '480px', overflowY: 'auto' }}
            >
              <div className={styles.drawerHeader}>
                <h3>{editingItem ? 'Edit Dish' : 'Add New Dish'}</h3>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className={styles.closeDrawerBtn}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveDrawerItem} className={styles.drawerForm} style={{ padding: '1.25rem' }}>
                {/* A. OPEN MENU SETTING (Owner / POS Only) */}
                <div style={{
                  padding: '12px 14px',
                  background: drawerForm.isOpenMenu ? '#fdf4ff' : '#f8fafc',
                  borderRadius: '10px',
                  border: drawerForm.isOpenMenu ? '1.5px solid #d946ef' : '1px solid #e2e8f0',
                  marginBottom: '1rem',
                  transition: 'all 0.2s'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: drawerForm.isOpenMenu ? '#fae8ff' : '#f1f5f9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px'
                      }}>

                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: drawerForm.isOpenMenu ? '#86198f' : '#1e293b' }}>
                          Open Item (Owner / POS Only)
                        </div>

                      </div>
                    </div>
                    <div
                      onClick={() => setDrawerForm(prev => {
                        const next = !prev.isOpenMenu;
                        return {
                          ...prev,
                          isOpenMenu: next,
                          isPosOnly: next,
                          category: next ? 'open_menu' : (prev.category === 'open_menu' ? 'main-courses' : prev.category)
                        };
                      })}
                      style={{
                        width: 40,
                        height: 22,
                        borderRadius: 100,
                        background: drawerForm.isOpenMenu ? '#c026d3' : '#cbd5e1',
                        position: 'relative',
                        cursor: 'pointer',
                        transition: 'background 0.2s',
                        flexShrink: 0
                      }}
                    >
                      <div style={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: '#ffffff',
                        position: 'absolute',
                        top: 3,
                        left: drawerForm.isOpenMenu ? 21 : 3,
                        transition: 'left 0.2s'
                      }} />
                    </div>
                  </div>
                </div>


                {/* Dish Name */}
                <div className={styles.formGroup}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Dish Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wagyu Truffle Burger"
                    value={drawerForm.name}
                    onChange={(e) => setDrawerForm({ ...drawerForm, name: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                {/* Description */}
                <div className={styles.formGroup}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Description</label>
                  <textarea
                    rows={2}
                    placeholder="Ingredients and flavour profile..."
                    value={drawerForm.description}
                    onChange={(e) => setDrawerForm({ ...drawerForm, description: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>

                {/* Price & Category (Category is hidden when Open Menu is enabled) */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: drawerForm.isOpenMenu ? '1fr' : '1fr 1fr',
                  gap: '12px',
                  marginBottom: '1rem'
                }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      placeholder="e.g. 350"
                      value={drawerForm.price}
                      onChange={(e) => setDrawerForm({ ...drawerForm, price: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                  </div>
                  {!drawerForm.isOpenMenu && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Category</label>
                        <button
                          type="button"
                          onClick={handleOpenAddCategoryModal}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#4f46e5',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3
                          }}
                        >
                          <Plus size={12} /> New Category
                        </button>
                      </div>
                      <select
                        value={drawerForm.category && drawerForm.category !== 'uncategorized' ? drawerForm.category : (sortedCategories.find(c => c.id !== 'all' && c.id !== 'uncategorized')?.id || 'main-courses')}
                        onChange={(e) => {
                          if (e.target.value === '__CREATE_NEW__') {
                            setIsQuickAddCatOpen(true);
                          } else {
                            setDrawerForm({ ...drawerForm, category: e.target.value });
                          }
                        }}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff' }}
                      >
                        {sortedCategories.filter(c => c.id !== 'all' && c.id !== 'uncategorized').map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                        <option value="__CREATE_NEW__" style={{ color: '#ea580c', fontWeight: 700 }}>+ Create New Category...</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Veg / Non-Veg Toggle (Radio Controls) */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>Dietary Type</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setDrawerForm({ ...drawerForm, isVeg: true })}
                      title="Vegetarian"
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: drawerForm.isVeg ? '2px solid #16a34a' : '1px solid #cbd5e1',
                        background: drawerForm.isVeg ? '#f0fdf4' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <VegNonVegBadge isVeg={true} size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerForm({ ...drawerForm, isVeg: false })}
                      title="Non-Vegetarian"
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: !drawerForm.isVeg ? '2px solid #dc2626' : '1px solid #cbd5e1',
                        background: !drawerForm.isVeg ? '#fef2f2' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <VegNonVegBadge isVeg={false} size={18} />
                    </button>
                  </div>
                </div>

                {/* Portion Sizes & Pricing Labels (Variants) */}
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: (drawerForm.variants && drawerForm.variants.length > 0) ? '10px' : '4px' }}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Layers size={14} color="#4f46e5" /> Portion Sizes & Custom Labels
                      </span>

                    </div>
                    <button
                      type="button"
                      onClick={handleAddVariant}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        border: '1px solid #c7d2fe',
                        background: '#eef2ff',
                        color: '#4f46e5',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <Plus size={13} /> Add Label
                    </button>
                  </div>

                  {drawerForm.variants && drawerForm.variants.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {drawerForm.variants.map((variant, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            background: '#ffffff',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0'
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <input
                              type="text"
                              placeholder="e.g. Regular / Large / Cheese"
                              value={variant.name}
                              onChange={(e) => handleUpdateVariant(idx, 'name', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '7px 10px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                fontSize: '12px',
                                fontWeight: 600
                              }}
                            />
                          </div>
                          <div style={{ width: '95px' }}>
                            <div style={{ position: 'relative' }}>
                              <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', fontSize: '12px', color: '#64748b', fontWeight: 700 }}>₹</span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                placeholder="Price"
                                value={variant.price}
                                onChange={(e) => handleUpdateVariant(idx, 'price', e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '7px 8px 7px 20px',
                                  borderRadius: '6px',
                                  border: '1px solid #cbd5e1',
                                  fontSize: '12px',
                                  fontWeight: 700
                                }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(idx)}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '6px',
                              border: '1px solid #fee2e2',
                              background: '#fef2f2',
                              color: '#ef4444',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0
                            }}
                            title="Remove label"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}

                    </div>
                  ) : (
                    <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                      No variation labels added. Base price (₹{drawerForm.price || '0'}) will apply for all orders.
                    </p>
                  )}
                </div>

                {/* Discount Section (OFF / ON Toggle) */}
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Percent size={14} color="#4f46e5" /> Promotional Discount
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Apply temporary price reduction</span>
                    </div>
                    <div
                      onClick={() => setDrawerForm({ ...drawerForm, hasDiscount: !drawerForm.hasDiscount })}
                      style={{
                        width: 40,
                        height: 22,
                        borderRadius: 100,
                        background: drawerForm.hasDiscount ? '#4f46e5' : '#cbd5e1',
                        position: 'relative',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                    >
                      <div style={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: '#ffffff',
                        position: 'absolute',
                        top: 3,
                        left: drawerForm.hasDiscount ? 21 : 3,
                        transition: 'left 0.2s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                      }} />
                    </div>
                  </div>

                  {drawerForm.hasDiscount && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setDrawerForm({ ...drawerForm, discountType: 'percentage' })}
                          style={{
                            padding: '8px',
                            borderRadius: '6px',
                            border: drawerForm.discountType === 'percentage' ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                            background: drawerForm.discountType === 'percentage' ? '#eef2ff' : '#ffffff',
                            color: drawerForm.discountType === 'percentage' ? '#4f46e5' : '#64748b',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Percentage (%)
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawerForm({ ...drawerForm, discountType: 'amount' })}
                          style={{
                            padding: '8px',
                            borderRadius: '6px',
                            border: drawerForm.discountType === 'amount' ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                            background: drawerForm.discountType === 'amount' ? '#eef2ff' : '#ffffff',
                            color: drawerForm.discountType === 'amount' ? '#4f46e5' : '#64748b',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Fixed Amount (₹)
                        </button>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                          {drawerForm.discountType === 'percentage' ? 'Discount Percentage (e.g. 15 for 15%)' : 'Discount Amount in ₹ (e.g. 50)'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          placeholder={drawerForm.discountType === 'percentage' ? '15' : '50'}
                          value={drawerForm.discountValue}
                          onChange={(e) => setDrawerForm({ ...drawerForm, discountValue: e.target.value })}
                          style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                        />
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Direct Device Image Upload */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>Dish Photograph (Device Upload)</label>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageFileSelect}
                    style={{ display: 'none' }}
                  />

                  {drawerForm.image ? (
                    <div style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                      <img
                        src={drawerForm.image}
                        alt="Dish Preview"
                        style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }}
                      />
                      <div style={{ position: 'absolute', bottom: 8, right: 8, display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: '#0f172a', color: '#ffffff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: 'none', background: '#ef4444', color: '#ffffff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed #cbd5e1',
                        borderRadius: '10px',
                        padding: '1.5rem',
                        textAlign: 'center',
                        background: '#f8fafc',
                        cursor: 'pointer'
                      }}
                    >
                      <ImagePlus size={28} color="#94a3b8" style={{ marginBottom: 6 }} />
                      <p style={{ fontSize: '12px', fontWeight: 700, color: '#334155', margin: '0 0 2px 0' }}>Click to upload image from device</p>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>PNG, JPG, WEBP up to 5MB</span>
                    </div>
                  )}
                </div>



                {/* B. NIGHT MENU & SHIFT AVAILABILITY COMMENTED OUT AS REQUESTED: DO NOT SHOW ON UI
              <div style={{
                padding: '14px',
                background: drawerForm.shiftAvailability !== 'all_day' || drawerForm.nightPrice ? '#f5f3ff' : '#f8fafc',
                borderRadius: '10px',
                border: drawerForm.shiftAvailability !== 'all_day' || drawerForm.nightPrice ? '1.5px solid #a855f7' : '1px solid #e2e8f0',
                marginBottom: '1.25rem',
                transition: 'all 0.2s'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '16px' }}>🌙</span>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#4c1d95' }}>
                      Night Menu & Shift Availability
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      Shift-based visibility (Customer QR & POS) and special late-night pricing.
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#475569', marginBottom: 5 }}>
                    Available In Shift
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    {[
                      { id: 'all_day', label: '☀️ All Day', sub: 'Day & Night' },
                      { id: 'day_only', label: '☀️ Day Only', sub: 'Hidden at night' },
                      { id: 'night_only', label: '🌙 Night Only', sub: 'Only late-night' }
                    ].map(opt => {
                      const isSel = (drawerForm.shiftAvailability || 'all_day') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDrawerForm(prev => ({
                            ...prev,
                            shiftAvailability: opt.id,
                            isNightMenu: opt.id === 'night_only' || Boolean(prev.nightPrice && Number(prev.nightPrice) > 0)
                          }))}
                          style={{
                            padding: '7px 4px',
                            borderRadius: '8px',
                            border: isSel ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                            background: isSel ? '#ede9fe' : '#ffffff',
                            color: isSel ? '#5b21b6' : '#334155',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s'
                          }}
                        >
                          <div style={{ fontSize: '11px', fontWeight: 700 }}>{opt.label}</div>
                          <div style={{ fontSize: '9px', color: isSel ? '#6d28d9' : '#94a3b8' }}>{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {drawerForm.shiftAvailability !== 'day_only' && (
                  <div style={{ paddingTop: '8px', borderTop: '1px solid #ddd6fe' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: '#5b21b6' }}>
                        🌙 Night Shift Price (₹)
                      </label>
                      <span style={{ fontSize: '10px', color: '#7c3aed', fontWeight: 600 }}>
                        Base: ₹{drawerForm.price || '0'}
                      </span>
                    </div>
                    <input
                      type="number"
                      placeholder={`e.g. ${drawerForm.price ? Number(drawerForm.price) + 20 : 150} (leave blank to use base ₹${drawerForm.price || '0'})`}
                      value={drawerForm.nightPrice}
                      onChange={(e) => setDrawerForm(prev => ({
                        ...prev,
                        nightPrice: e.target.value,
                        isNightMenu: prev.shiftAvailability === 'night_only' || Boolean(e.target.value && Number(e.target.value) > 0)
                      }))}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #c4b5fd',
                        background: '#ffffff',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#1e293b',
                        boxSizing: 'border-box'
                      }}
                    />
                    <span style={{ fontSize: '10px', color: '#6d28d9', marginTop: '4px', display: 'block' }}>
                      ⚡ During night shift hours, customer QR code and POS automatically show this price.
                    </span>
                  </div>
                )}
              </div>
              */}

                {/* Availability Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>Item Availability</span>
                  <div
                    onClick={() => setDrawerForm({ ...drawerForm, available: !drawerForm.available })}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 700, color: drawerForm.available ? '#10b981' : '#64748b' }}>
                      {drawerForm.available ? 'Available (In Stock)' : 'Out of Stock'}
                    </span>
                    <div style={{
                      width: 36,
                      height: 20,
                      borderRadius: 100,
                      background: drawerForm.available ? '#10b981' : '#cbd5e1',
                      position: 'relative',
                      transition: 'background 0.2s'
                    }}>
                      <div style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: '#ffffff',
                        position: 'absolute',
                        top: 3,
                        left: drawerForm.available ? 19 : 3,
                        transition: 'left 0.2s'
                      }} />
                    </div>
                  </div>
                </div>

                {/* Inventory & Smart BOM Section (Variant-wise Recipes, Direct Retail, Add-ons) */}
                <MenuRecipeDrawerSection
                  menuItemId={editingItem?._id}
                  basePrice={drawerForm.price}
                  variants={drawerForm.variants}
                  addons={editingItem?.addons || []}
                  value={drawerRecipes}
                  onChange={setDrawerRecipes}
                />

                {/* Sticky Bottom Action Bar */}
                <div style={{
                  display: 'flex',
                  gap: 10,
                  position: 'sticky',
                  bottom: 0,
                  background: '#ffffff',
                  paddingTop: '10px',
                  paddingBottom: '6px',
                  borderTop: '1px solid #e2e8f0',
                  zIndex: 10
                }}>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingDish}
                    style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#4f46e5', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {isSavingDish ? 'Saving Dish...' : 'Save Dish & Recipe'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        <CancelDispositionModal
          isOpen={Boolean(cancelModalOrder)}
          order={cancelModalOrder}
          onClose={() => setCancelModalOrder(null)}
          onConfirm={handleConfirmCancelOrder}
          isSubmitting={isCancellingOrder}
        />

        {/* DELETE CONFIRMATION MODAL */}
        <AnimatePresence>
          {deleteConfirmItem && (
            <div style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '1rem'
            }} onClick={() => setDeleteConfirmItem(null)}>
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: '18px',
                  padding: '1.75rem',
                  width: '100%',
                  maxWidth: '400px',
                  boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
                  textAlign: 'center'
                }}
              >
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto' }}>
                  <AlertTriangle size={24} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: '#0f172a', margin: '0 0 6px 0' }}>Delete "{deleteConfirmItem.name}"?</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1.5rem 0' }}>This will permanently remove the dish from your restaurant menu catalog.</p>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmItem(null)}
                    style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteItem}
                    disabled={isDeleting}
                    style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', background: '#ef4444', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* PWA Install Guide Modal */}
        <PWAInstallModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          deferredPrompt={deferredPrompt}
          isInstalled={isInstalled}
          isIOS={isIOS}
          isAndroid={isAndroid}
        />

        {/* Support Ticket Modal with optional screenshot upload */}
        <SupportModal
          isOpen={showSupportModal}
          onClose={() => setShowSupportModal(false)}
          tenantInfo={tenantInfo}
        />

        {/* SIGN OUT CONFIRMATION MODAL */}
        <AnimatePresence>
          {showLogoutModal && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 99999,
                padding: '1rem'
              }}
              onClick={() => setShowLogoutModal(false)}
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 10 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: '20px',
                  padding: '2rem 1.75rem',
                  width: '100%',
                  maxWidth: '420px',
                  boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.3)',
                  textAlign: 'center',
                  position: 'relative'
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#64748b',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  title="Close"
                >
                  <X size={16} />
                </button>

                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: '#fee2e2',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.25rem auto'
                  }}
                >
                  <LogOut size={26} strokeWidth={2.2} />
                </div>

                <h2 style={{ margin: '0 0 8px 0', fontSize: '1.3rem', fontWeight: 700, color: '#0f172a' }}>
                  Confirm Sign Out
                </h2>

                <p style={{ margin: '0 0 1.75rem 0', fontSize: '14px', color: '#64748b', lineHeight: 1.5 }}>
                  Are you sure you really want to sign out? You will need to log in again to access the dashboard.
                </p>

                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setShowLogoutModal(false)}
                    style={{
                      flex: 1,
                      padding: '11px 16px',
                      borderRadius: '11px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#475569',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      transition: 'background 0.15s'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLogoutModal(false);
                      logout();
                    }}
                    style={{
                      flex: 1,
                      padding: '11px 16px',
                      borderRadius: '11px',
                      border: 'none',
                      background: '#dc2626',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 14px rgba(220, 38, 38, 0.3)',
                      transition: 'opacity 0.15s'
                    }}
                  >
                    Yes, Sign Out
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* 7-DAY NOTIFICATION HISTORY SLIDE-OVER DRAWER */}
        <AnimatePresence>
          {showNotificationsDrawer && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.45)',
                backdropFilter: 'blur(3px)',
                zIndex: 99999,
                display: 'flex',
                justifyContent: 'flex-end'
              }}
              onClick={() => setShowNotificationsDrawer(false)}
            >
              <motion.div
                initial={{ x: 400, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 400, opacity: 0 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  maxWidth: '420px',
                  height: '100%',
                  backgroundColor: '#ffffff',
                  boxShadow: '-8px 0 30px rgba(0,0,0,0.15)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden'
                }}
              >
                {/* Drawer Header */}
                <div style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f8fafc'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: '10px',
                      background: '#eff6ff',
                      color: '#2563eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Bell size={18} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: '#0f172a' }}>
                        Notifications
                      </h3>
                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                        Activity log of the last 7 days
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllNotifsRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#2563eb',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 8px',
                          borderRadius: '6px'
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotificationsDrawer(false)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        cursor: 'pointer',
                        padding: 4,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem' }}>
                  {/* ACTIVE PENDING BILL & SERVICE REQUESTS */}
                  {pendingServiceRequests.length > 0 && (
                    <div style={{
                      marginBottom: '18px',
                      background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
                      border: '1.5px solid #fdba74',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      boxShadow: '0 4px 12px rgba(234, 88, 12, 0.12)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{
                            display: 'inline-block',
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: '#ea580c',
                            boxShadow: '0 0 8px #ea580c'
                          }} />
                          <strong style={{ fontSize: '0.82rem', color: '#9a3412', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                            Active Requests ({pendingServiceRequests.length})
                          </strong>
                        </div>
                        <span style={{ fontSize: '0.68rem', color: '#c2410c', fontWeight: 700 }}>
                          Customer waiting
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {pendingServiceRequests.map((req) => {
                          const isBill = req.type === 'request_bill';
                          return (
                            <div
                              key={req._id || req.id}
                              style={{
                                background: '#ffffff',
                                border: '1.2px solid #fed7aa',
                                borderRadius: '10px',
                                padding: '10px 12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '10px',
                                boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
                              }}
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#0f172a' }}>
                                    {isBill ? '💳' : '🛎️'} Table {req.tableNumber}
                                  </span>
                                  <span style={{
                                    fontSize: '0.65rem',
                                    fontWeight: 700,
                                    background: isBill ? '#ffedd5' : '#fef3c7',
                                    color: isBill ? '#c2410c' : '#b45309',
                                    padding: '2px 6px',
                                    borderRadius: '4px'
                                  }}>
                                    {isBill ? `Bill (${req.paymentMethod || 'UPI'})` : 'Staff Call'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                                  {isBill ? `Total: ₹${Math.round(req.amount || 0)}` : (req.customerName || 'Customer assistance')}
                                  {req.customerPhone ? ` • ${req.customerPhone}` : ''}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleResolveServiceRequest(req._id || req.id);
                                    if (isBill) {
                                      setShowNotificationsDrawer(false);
                                      setPosSelectedTable(req.tableNumber);
                                      navigate(`/admin/pos?table=${encodeURIComponent(req.tableNumber)}`);
                                    }
                                  }}
                                  style={{
                                    background: '#ea580c',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {isBill ? 'Settle in POS →' : 'Attended ✓'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveServiceRequest(req._id || req.id)}
                                  title="Dismiss Alert"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#94a3b8',
                                    cursor: 'pointer',
                                    padding: '3px'
                                  }}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {isLoadingNotifications ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                      <Loader size={24} className={styles.spinIcon} color="#2563eb" style={{ margin: '0 auto 10px auto' }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Loading 7-day notifications...</span>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#94a3b8' }}>
                      <Bell size={36} color="#cbd5e1" style={{ margin: '0 auto 12px auto' }} />
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem', color: '#475569', fontWeight: 700 }}>
                        No notifications in the last 7 days
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>
                        New customer orders, KOT status transitions, and table settlements will appear here.
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      {groupedNotifications.map((group) => (
                        <div key={group.dateStr}>
                          {/* Date Divider Badge Header */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            margin: '0 0 10px 0',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            background: '#f1f5f9',
                            color: '#475569',
                            fontSize: '0.73rem',
                            fontWeight: 600,
                            letterSpacing: '0.03em',
                            textTransform: 'uppercase'
                          }}>
                            <Calendar size={13} color="#64748b" />
                            <span>{group.label}</span>
                            <span style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 600 }}>({group.items.length})</span>
                            <div style={{ flex: 1, height: '1px', background: '#cbd5e1', marginLeft: 4 }} />
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {group.items.map((notif) => {
                              const notifDate = new Date(notif.timestamp);
                              const isToday = notifDate.toDateString() === new Date().toDateString();
                              const readIds = JSON.parse(localStorage.getItem('serviq_read_notifs') || '[]');
                              const isUnread = !readIds.includes(notif.id);

                              let IconComp = Bell;
                              let iconColor = '#2563eb';
                              let iconBg = '#eff6ff';

                              if (notif.type === 'new_order') {
                                IconComp = ShoppingBag;
                                iconColor = '#4f46e5';
                                iconBg = '#eef2ff';
                              } else if (notif.type === 'preparing') {
                                IconComp = ChefHat;
                                iconColor = '#d97706';
                                iconBg = '#fef3c7';
                              } else if (notif.type === 'ready') {
                                IconComp = CheckCircle2;
                                iconColor = '#16a34a';
                                iconBg = '#dcfce7';
                              } else if (notif.type === 'completed') {
                                IconComp = Receipt;
                                iconColor = '#059669';
                                iconBg = '#ecfdf5';
                              } else if (notif.type === 'bill_requested') {
                                IconComp = CreditCard;
                                iconColor = '#ea580c';
                                iconBg = '#fff7ed';
                              } else if (notif.type === 'call_waiter') {
                                IconComp = Bell;
                                iconColor = '#d97706';
                                iconBg = '#fef3c7';
                              }

                              return (
                                <div
                                  key={notif.id}
                                  onClick={() => {
                                    const updated = Array.from(new Set([...readIds, notif.id]));
                                    localStorage.setItem('serviq_read_notifs', JSON.stringify(updated));
                                    setUnreadNotifsCount(prev => Math.max(0, prev - 1));
                                  }}
                                  style={{
                                    padding: '12px 14px',
                                    borderRadius: '12px',
                                    border: isUnread ? '1.5px solid #bfdbfe' : '1px solid #e2e8f0',
                                    backgroundColor: isUnread ? '#f8faff' : '#ffffff',
                                    boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                                    display: 'flex',
                                    gap: 12,
                                    alignItems: 'flex-start',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    position: 'relative'
                                  }}
                                >
                                  <div style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: '10px',
                                    background: iconBg,
                                    color: iconColor,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    marginTop: 2
                                  }}>
                                    <IconComp size={17} />
                                  </div>

                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                                      <h4 style={{
                                        margin: 0,
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#0f172a',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        {notif.title}
                                      </h4>
                                      {isUnread && (
                                        <span style={{
                                          width: 7,
                                          height: 7,
                                          borderRadius: '50%',
                                          background: '#2563eb',
                                          flexShrink: 0,
                                          marginTop: 4
                                        }} />
                                      )}
                                    </div>

                                    <p style={{
                                      margin: '3px 0 6px 0',
                                      fontSize: '0.78rem',
                                      color: '#475569',
                                      lineHeight: 1.4
                                    }}>
                                      {notif.message}
                                    </p>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.7rem', color: '#94a3b8' }}>
                                      <span>
                                        {isToday
                                          ? `Today at ${notifDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                          : notifDate.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                      </span>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        {notif.amount > 0 && (
                                          <strong style={{ color: '#0f172a', fontWeight: 600 }}>
                                            ₹{notif.amount}
                                          </strong>
                                        )}
                                        {notif.type === 'bill_requested' && notif.tableNumber && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setShowNotificationsDrawer(false);
                                              setPosSelectedTable(notif.tableNumber);
                                              navigate(`/admin/pos?table=${encodeURIComponent(notif.tableNumber)}`);
                                            }}
                                            style={{
                                              background: '#ea580c',
                                              border: 'none',
                                              color: '#ffffff',
                                              borderRadius: '5px',
                                              padding: '2px 8px',
                                              fontSize: '0.7rem',
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                              boxShadow: '0 1px 3px rgba(234, 88, 12, 0.3)'
                                            }}
                                          >
                                            Open POS →
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Drawer Footer */}
                <div style={{
                  padding: '0.85rem 1.25rem',
                  borderTop: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.75rem',
                  color: '#64748b'
                }}>
                  <span>Total: {notifications.length} events logged</span>
                  <button
                    type="button"
                    onClick={() => {
                      fetchNotifications();
                      fetchServiceRequests();
                      toast.success('Notifications refreshed');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <RefreshCw size={12} /> Refresh
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Category Manager Modal (Add / Edit Category) */}
        <AnimatePresence>
          {isCategoryModalOpen && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCategoryModalOpen(false)}
                style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)' }}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                style={{ position: 'relative', width: '92%', maxWidth: '480px', background: '#ffffff', borderRadius: '18px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', zIndex: 10 }}
              >
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: '#eef2ff', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {categoryModalMode === 'add' ? <Plus size={18} /> : <Edit3 size={18} />}
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#0f172a' }}>
                      {categoryModalMode === 'add' ? 'Add New Category' : `Edit Category: ${editingCategoryData?.name || ''}`}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(false)}
                    style={{ border: 'none', background: '#f1f5f9', width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}
                  >
                    <X size={15} />
                  </button>
                </div>

                <form onSubmit={handleSaveCategory} style={{ padding: '20px 24px' }}>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      placeholder="e.g. Starters, Milkshakes, Coolers, Breads"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '14px', outline: 'none', fontWeight: 600, color: '#0f172a' }}
                    />
                    <p style={{ margin: '6px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                      {categoryModalMode === 'edit'
                        ? 'Renaming will automatically update all existing dishes linked to this category.'
                        : 'This category will appear across your Menu Catalog, POS Terminal, and Table QR Menus.'}
                    </p>
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
                      Select Category Icon
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                      {AVAILABLE_CATEGORY_ICONS.map((iconItem) => {
                        const IconComponent = iconItem.Component;
                        const isSelected = newCatIcon === iconItem.id;
                        return (
                          <button
                            key={iconItem.id}
                            type="button"
                            onClick={() => setNewCatIcon(iconItem.id)}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 4,
                              padding: '8px 4px',
                              borderRadius: '10px',
                              border: isSelected ? '2px solid #4f46e5' : '1px solid #e2e8f0',
                              background: isSelected ? '#eef2ff' : '#f8fafc',
                              color: isSelected ? '#4f46e5' : '#64748b',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <IconComponent size={18} />
                            <span style={{ fontSize: '10px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                              {iconItem.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(false)}
                      style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#475569', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{ padding: '9px 22px', borderRadius: '10px', border: 'none', background: '#4f46e5', color: '#ffffff', fontWeight: 700, fontSize: '13px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)', display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      {categoryModalMode === 'add' ? <Plus size={14} /> : <Check size={14} />}
                      {categoryModalMode === 'add' ? 'Create Category' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Category Delete Confirmation Modal */}
        <AnimatePresence>
          {categoryToDelete && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setCategoryToDelete(null)}
                style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)' }}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                style={{ position: 'relative', width: '92%', maxWidth: '440px', background: '#ffffff', borderRadius: '18px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', zIndex: 10, padding: '24px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1rem' }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Trash2 size={22} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                      Delete Category?
                    </h3>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                      Category: <strong style={{ color: '#0f172a' }}>{categoryToDelete.name}</strong>
                    </p>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', borderRadius: 12, padding: '12px 16px', border: '1px solid #e2e8f0', marginBottom: '1.25rem', fontSize: '12px', color: '#475569', lineHeight: 1.5 }}>
                  {(() => {
                    const affectedCount = items.filter(i => itemMatchesCategory(i, categoryToDelete.id, categories)).length;
                    if (affectedCount > 0) {
                      return (
                        <div>
                          ⚠️ <strong>{affectedCount} dish(es)</strong> in this category will be preserved safely in <strong>"All Items"</strong> as Uncategorized. You can reassign them anytime.
                        </div>
                      );
                    }
                    return <div>This category has 0 dishes and will be safely removed from your menu.</div>;
                  })()}
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setCategoryToDelete(null)}
                    style={{ padding: '9px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#475569', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleExecuteDeleteCategory}
                    style={{ padding: '9px 20px', borderRadius: '10px', border: 'none', background: '#ef4444', color: '#ffffff', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)' }}
                  >
                    <Trash2 size={14} /> Delete Category
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ========================================================= */}
        {/* AI MENU CARD SCAN & BULK IMPORT MODAL                     */}
        {/* ========================================================= */}
        <AnimatePresence>
          {isImportModalOpen && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(5px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 99999,
                padding: '1.25rem'
              }}
              onClick={() => {
                if (!isExtracting && !isSavingExtracted) {
                  setIsImportModalOpen(false);
                }
              }}
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 15 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: '20px',
                  width: '100%',
                  maxWidth: extractedItems.length > 0 ? '980px' : '640px',
                  maxHeight: '90vh',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.3)',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  transition: 'max-width 0.3s ease'
                }}
              >
                {/* MODAL HEADER */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem 1.75rem',
                  borderBottom: '1px solid #f1f5f9',
                  background: '#fafafa'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid #c7d2fe',
                      color: '#4f46e5'
                    }}>
                      <Sparkles size={22} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                        AI Menu Card Scanner
                        <span style={{ fontSize: '10px', background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: '12px', fontWeight: 800 }}>
                          VISION OCR
                        </span>
                      </h3>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                        {extractedItems.length === 0
                          ? 'Upload a photo of your paper menu to auto-import all dishes with prices & categories'
                          : `Review and edit ${extractedItems.length} extracted dishes before publishing to catalog`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isExtracting && !isSavingExtracted) {
                        setIsImportModalOpen(false);
                        setExtractedItems([]);
                        setImportingFile(null);
                        setImportingPreviewUrl('');
                        setExtractionProgress(0);
                        setPatienceMessage('');
                      }
                    }}
                    disabled={isExtracting || isSavingExtracted}
                    style={{
                      background: '#f1f5f9',
                      border: 'none',
                      borderRadius: '10px',
                      width: 34,
                      height: 34,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#64748b',
                      cursor: (isExtracting || isSavingExtracted) ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* PROGRESS BAR (DURING EXTRACTION) */}
                {(isExtracting || (extractionProgress > 0 && extractionProgress < 100)) && (
                  <div style={{ padding: '1.1rem 1.75rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: '12px', fontWeight: 700 }}>
                      <span style={{ color: '#4f46e5', display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                        <Loader size={14} className={styles.spin} /> {extractionStageText}
                      </span>
                      <span style={{ color: '#4338ca', fontWeight: 800, background: '#ede9fe', padding: '2px 9px', borderRadius: '12px', fontSize: '11px', letterSpacing: '0.02em' }}>
                        {extractionProgress}%
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 6, overflow: 'hidden', position: 'relative' }}>
                      <div style={{
                        width: `${extractionProgress}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #4f46e5 0%, #6366f1 50%, #818cf8 100%)',
                        borderRadius: 6,
                        transition: 'width 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 0 10px rgba(79, 70, 229, 0.35)'
                      }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: '11px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4f46e5', fontWeight: 600 }}>
                        <Clock size={12} color="#6366f1" /> {patienceMessage || 'Thanks for your patience...'}
                      </span>
                      <span style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                        Vision AI Engine
                      </span>
                    </div>
                  </div>
                )}

                {/* MODAL BODY */}
                <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
                  {extractedItems.length === 0 ? (
                    // STAGE 1: FILE UPLOAD & PREVIEW
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <input
                        type="file"
                        ref={menuCardInputRef}
                        onChange={(e) => handleSelectMenuCardFile(e.target.files[0])}
                        accept="image/*,application/pdf,.pdf"
                        style={{ display: 'none' }}
                      />

                      {!importingFile ? (
                        <div
                          onClick={() => menuCardInputRef.current?.click()}
                          onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#0284c7'; e.currentTarget.style.background = '#f0f9ff'; }}
                          onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#fafafa'; }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.currentTarget.style.borderColor = '#cbd5e1';
                            e.currentTarget.style.background = '#fafafa';
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              handleSelectMenuCardFile(e.dataTransfer.files[0]);
                            }
                          }}
                          style={{
                            border: '2px dashed #cbd5e1',
                            borderRadius: '16px',
                            background: '#fafafa',
                            padding: '2.5rem 1.5rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 12,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div style={{ position: 'relative', width: 68, height: 68, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ width: 60, height: 60, borderRadius: '20px', background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)', border: '1px solid #c7d2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4f46e5', boxShadow: '0 8px 16px -4px rgba(79, 70, 229, 0.15)' }}>
                              <Upload size={28} />
                            </div>
                            <div style={{ position: 'absolute', bottom: -2, right: -2, width: 26, height: 26, borderRadius: '8px', background: '#ffffff', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4f46e5', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                              <Sparkles size={14} />
                            </div>
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1e293b' }}>
                              Upload Menu Card (Image or PDF)
                            </p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                              Drag & drop or browse physical menu photos (JPG, PNG, WebP) or multi-page PDF documents
                            </p>
                          </div>

                          {/* DUAL ACTION BUTTONS: UPLOAD IMAGE OR UPLOAD PDF */}
                          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }} onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => {
                                if (menuCardInputRef.current) {
                                  menuCardInputRef.current.accept = 'image/*';
                                  menuCardInputRef.current.click();
                                }
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '9px 18px',
                                borderRadius: '10px',
                                background: '#ffffff',
                                border: '1.5px solid #e2e8f0',
                                color: '#1e293b',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                                transition: 'all 0.2s ease'
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#4f46e5'; e.currentTarget.style.color = '#4f46e5'; e.currentTarget.style.background = '#f5f3ff'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#1e293b'; e.currentTarget.style.background = '#ffffff'; }}
                            >
                              <Camera size={16} color="#4f46e5" /> Upload Menu Image
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (menuCardInputRef.current) {
                                  menuCardInputRef.current.accept = 'application/pdf,.pdf';
                                  menuCardInputRef.current.click();
                                }
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '9px 18px',
                                borderRadius: '10px',
                                background: '#ffffff',
                                border: '1.5px solid #e2e8f0',
                                color: '#1e293b',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                                transition: 'all 0.2s ease'
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#ef4444'; e.currentTarget.style.color = '#dc2626'; e.currentTarget.style.background = '#fef2f2'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#1e293b'; e.currentTarget.style.background = '#ffffff'; }}
                            >
                              <FileText size={16} color="#ef4444" /> Upload Menu PDF
                            </button>
                          </div>
... [truncated for diff preview]
                        </div>
                      ) : (
                        <div style={{
                          border: '1px solid #e2e8f0',
                          borderRadius: '16px',
                          padding: '1.25rem',
                          background: '#f8fafc',
                          display: 'flex',
                          gap: '1.25rem',
                          alignItems: 'center'
                        }}>
                          {importingPreviewUrl && importingPreviewUrl !== 'pdf' ? (
                            <div style={{ width: 100, height: 100, borderRadius: 12, overflow: 'hidden', background: '#000000', flexShrink: 0, border: '1px solid #cbd5e1' }}>
                              <img src={importingPreviewUrl} alt="Menu Card" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                          ) : (
                            <div style={{
                              width: 100,
                              height: 100,
                              borderRadius: 12,
                              background: '#fee2e2',
                              border: '1px solid #fca5a5',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              color: '#dc2626',
                              gap: 4
                            }}>
                              <FileText size={36} />
                              <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }}>PDF Document</span>
                            </div>
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                              <CheckCircle2 size={18} color="#10b981" />
                              <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                                {importingPreviewUrl === 'pdf' ? 'Menu PDF Ready' : 'Menu Photo Ready'}
                              </span>
                            </div>
                            <p style={{ margin: 0, fontSize: '12px', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                              {importingFile.name}
                            </p>
                            <p style={{ margin: '2px 0 10px 0', fontSize: '11px', color: '#94a3b8' }}>
                              {(importingFile.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (menuCardInputRef.current) {
                                    menuCardInputRef.current.accept = 'image/*,application/pdf,.pdf';
                                    menuCardInputRef.current.click();
                                  }
                                }}
                                disabled={isExtracting}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: '6px',
                                  background: '#ffffff',
                                  border: '1px solid #cbd5e1',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  color: '#475569',
                                  cursor: 'pointer'
                                }}
                              >
                                Choose Different File
                              </button>
                              <button
                                type="button"
                                onClick={() => { setImportingFile(null); setImportingPreviewUrl(''); }}
                                disabled={isExtracting}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: '6px',
                                  background: 'transparent',
                                  border: 'none',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  color: '#ef4444',
                                  cursor: 'pointer'
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ACTION BUTTON */}
                      <button
                        type="button"
                        onClick={handleImportMenu}
                        disabled={!importingFile || isExtracting}
                        style={{
                          padding: '13px 22px',
                          borderRadius: '12px',
                          border: 'none',
                          background: (!importingFile || isExtracting) ? '#f1f5f9' : 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
                          color: (!importingFile || isExtracting) ? '#94a3b8' : '#ffffff',
                          fontSize: '14px',
                          fontWeight: 700,
                          cursor: (!importingFile || isExtracting) ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          boxShadow: (!importingFile || isExtracting) ? 'none' : '0 4px 16px rgba(79, 70, 229, 0.3)',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {isExtracting ? (
                          <>
                            <Loader size={18} className={styles.spin} /> Scanning & Extracting Dishes...
                          </>
                        ) : (
                          <>
                            <Sparkles size={18} /> Scan & Extract Menu Dishes
                          </>
                        )}
                      </button>

                      <div style={{
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        color: '#475569',
                        lineHeight: 1.5,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10
                      }}>
                        <Sparkles size={16} color="#6366f1" style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>
                          <strong style={{ color: '#0f172a' }}>Smart Layout Detection:</strong> Supports printed menu cards, chalkboard menus, flyers, and multi-page PDFs. Dish names, prices, categories, and dietary tags are detected automatically for your review.
                        </div>
                      </div>
                    </div>
                  ) : (
                    // STAGE 2: REVIEW & EDIT EXTRACTED DISHES
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        padding: '10px 14px',
                        background: '#ecfdf5',
                        borderRadius: '12px',
                        border: '1px solid #a7f3d0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <CheckCircle2 size={18} color="#059669" />
                          <span style={{ fontSize: '13px', fontWeight: 800, color: '#065f46' }}>
                            Detected {extractedItems.length} dishes ready for import
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={handleAddManualExtractedItem}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              background: '#ffffff',
                              border: '1px solid #10b981',
                              color: '#059669',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <Plus size={13} /> Add Dish
                          </button>
                          <button
                            type="button"
                            onClick={() => { setExtractedItems([]); setExtractionProgress(0); }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              background: '#ffffff',
                              border: '1px solid #cbd5e1',
                              color: '#475569',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Re-scan Photo
                          </button>
                        </div>
                      </div>

                      {/* EDITABLE DISH LIST */}
                      <div style={{
                        maxHeight: '440px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        paddingRight: 4
                      }}>
                        {extractedItems.map((item, idx) => (
                          <div
                            key={item.id || idx}
                            style={{
                              background: '#f8fafc',
                              borderRadius: '14px',
                              border: '1px solid #e2e8f0',
                              padding: '12px 14px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12
                            }}
                          >
                            {/* Dish Image */}
                            <div style={{
                              width: 52,
                              height: 52,
                              borderRadius: 10,
                              overflow: 'hidden',
                              background: '#e2e8f0',
                              flexShrink: 0,
                              border: '1px solid #cbd5e1'
                            }}>
                              <img
                                src={item.image && !item.image.includes(LEGACY_EGG_DEFAULT_MARKER) ? item.image : DEFAULT_FOOD_IMAGE}
                                alt={item.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = resolveFoodImage(item.name, item.category, item.type !== 'non-veg');
                                }}
                              />
                            </div>

                            {/* Name & Description */}
                            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) => handleUpdateExtractedItem(idx, 'name', e.target.value)}
                                placeholder="Dish Name"
                                style={{
                                  width: '100%',
                                  padding: '6px 10px',
                                  borderRadius: '8px',
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color: '#0f172a',
                                  outline: 'none'
                                }}
                              />
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => handleUpdateExtractedItem(idx, 'description', e.target.value)}
                                placeholder="Description"
                                style={{
                                  width: '100%',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid #e2e8f0',
                                  background: '#ffffff',
                                  fontSize: '11px',
                                  color: '#64748b',
                                  outline: 'none'
                                }}
                              />
                            </div>

                            {/* Category Select */}
                            <div style={{ width: 140, flexShrink: 0 }}>
                              <select
                                value={item.category}
                                onChange={(e) => handleUpdateExtractedItem(idx, 'category', e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '6px 8px',
                                  borderRadius: '8px',
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: '#334155',
                                  outline: 'none'
                                }}
                              >
                                {categories.filter(c => c.id !== 'all').map(cat => (
                                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                                ))}
                                {!categories.some(c => (c.name || '').toLowerCase() === (item.category || '').toLowerCase() || (c.id || '').toLowerCase() === (item.category || '').toLowerCase()) && (
                                  <option value={item.category}>✨ {item.category} (New)</option>
                                )}
                              </select>
                            </div>

                            {/* Veg / Non-Veg Toggle Badge */}
                            <button
                              type="button"
                              onClick={() => handleUpdateExtractedItem(idx, 'type', item.type === 'veg' ? 'non-veg' : 'veg')}
                              title={item.type === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                              style={{
                                padding: '5px 8px',
                                borderRadius: '8px',
                                border: item.type === 'veg' ? '1.5px solid #10b981' : '1.5px solid #ef4444',
                                background: item.type === 'veg' ? '#ecfdf5' : '#fef2f2',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              <VegNonVegBadge isVeg={item.type === 'veg'} size={15} />
                            </button>

                            {/* Price input */}
                            <div style={{ width: 85, position: 'relative', flexShrink: 0 }}>
                              <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', fontSize: '12px', color: '#64748b', fontWeight: 700 }}>₹</span>
                              <input
                                type="number"
                                value={item.price}
                                onChange={(e) => handleUpdateExtractedItem(idx, 'price', e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '6px 8px 6px 20px',
                                  borderRadius: '8px',
                                  border: '1px solid #cbd5e1',
                                  background: '#ffffff',
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color: '#0f172a',
                                  textAlign: 'right',
                                  outline: 'none'
                                }}
                              />
                            </div>

                            {/* Delete Item */}
                            <button
                              type="button"
                              onClick={() => handleRemoveExtractedItem(idx)}
                              title="Remove from batch"
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94a3b8',
                                cursor: 'pointer',
                                padding: 6,
                                borderRadius: 6,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                              onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* PUBLISH ACTION BAR */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '1rem',
                        borderTop: '1px solid #e2e8f0'
                      }}>
                        <div style={{ fontSize: '13px', color: '#64748b' }}>
                          Ready to save <strong style={{ color: '#0f172a' }}>{extractedItems.length} dishes</strong> directly to catalog
                        </div>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setIsImportModalOpen(false);
                              setExtractedItems([]);
                              setImportingFile(null);
                            }}
                            disabled={isSavingExtracted}
                            style={{
                              padding: '10px 18px',
                              borderRadius: '10px',
                              background: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              color: '#475569',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveExtracted}
                            disabled={isSavingExtracted || extractedItems.length === 0}
                            style={{
                              padding: '10px 22px',
                              borderRadius: '10px',
                              border: 'none',
                              background: isSavingExtracted ? '#94a3b8' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                              color: '#ffffff',
                              fontSize: '13px',
                              fontWeight: 800,
                              cursor: isSavingExtracted ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              boxShadow: isSavingExtracted ? 'none' : '0 4px 14px rgba(16, 185, 129, 0.35)'
                            }}
                          >
                            {isSavingExtracted ? (
                              <>
                                <Loader size={16} className={styles.spin} /> Saving to Menu...
                              </>
                            ) : (
                              <>
                                <Check size={16} /> Publish {extractedItems.length} Dishes to Menu
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Khushi AI Copilot & Real-Time Issue Desk */}
        {hasModuleAccess(tenantInfo?.subscription, MODULE_KEYS.AI_COPILOT) && (
          <CafeAICopilotChatbot
            tenantInfo={tenantInfo}
            isOpen={isKhushiOpen}
            onToggle={setIsKhushiOpen}
            showFloatingLauncher={false}
          />
        )}

      </div>
    );
  }