import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import styles from './SuperAdminDashboard.module.css';
import {
    BarChart3, Users, CreditCard, Building, Plus, LogOut, Trash2, Zap,
    ChevronLeft, ChevronRight, ShieldAlert, ShieldCheck, Clock, AlertTriangle, CheckCircle2, History, X, Lock, Image, User, Mail, Phone, MapPin, Upload,
    Activity, TrendingUp, Globe, Smartphone, Laptop, Search, RefreshCw, Eye, ArrowUpRight, Filter,
    SlidersHorizontal, PowerOff, Power,
    Compass, Send, Link as LinkIcon, Copy, UserCheck, DollarSign, Sparkles,
    Edit3, KeyRound, EyeOff, ChevronDown, Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { API_URL as API } from '../config/api';
import { getSharedAuth } from '../utils/authStorage';
import { TableRowSkeleton } from './common/SkeletonLoader';
import { CUSTOM_ADDONS, PLAN_TIERS } from '../config/subscriptionPlans';

const PLAN_OPTIONS = [
    {
        id: 'starter',
        badge: '🚀',
        name: 'Starter Plan',
        price: '₹499/mo',
        accentColor: '#2563eb',
        bgColor: '#eff6ff',
        desc: 'Counter POS, Menu, Orders, Dashboard & Settings'
    },
    {
        id: 'growth',
        badge: '★',
        name: 'Growth Plan',
        price: '₹799/mo',
        accentColor: '#ea580c',
        bgColor: '#fff7ed',
        desc: 'Starter + Table Suite (QR, KDS, Temp, Layout) + Khata + Item Summary'
    },
    {
        id: 'pro',
        badge: '■',
        name: 'Pro Plan',
        price: '₹999/mo',
        accentColor: '#7c3aed',
        bgColor: '#faf5ff',
        desc: 'All 16 Modules Unlocked (Full Enterprise Suite)'
    },
    {
        id: 'custom',
        badge: '⚙️',
        name: 'Custom Plan',
        price: 'Base ₹499 + Add-ons',
        accentColor: '#0891b2',
        bgColor: '#ecfeff',
        desc: 'Pick only the modular add-ons your business needs'
    },
    {
        id: 'free_trial',
        badge: '🎁',
        name: '14-Day Free Trial',
        price: '₹0 (Free)',
        accentColor: '#059669',
        bgColor: '#ecfdf5',
        desc: 'Zero-cost evaluation period with modular or full access'
    }
];

const SuperAdminDashboard = () => {
    const [tenants, setTenants] = useState([]);
    const [leads, setLeads] = useState([]);
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // Collapsible Sidebar State
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState('businesses'); // 'businesses', 'inquiries', 'tickets', 'analytics', 'history'

    // Analytics & Traffic State
    const [analyticsStats, setAnalyticsStats] = useState(null);
    const [activities, setActivities] = useState([]);
    const [activitiesTotal, setActivitiesTotal] = useState(0);
    const [activitiesPage, setActivitiesPage] = useState(1);
    const [activitiesPages, setActivitiesPages] = useState(1);
    const [activityCategory, setActivityCategory] = useState('all'); // 'all', 'Traffic', 'Lead', 'Orders', 'Auth'
    const [activitySearch, setActivitySearch] = useState('');
    const [loadingAnalytics, setLoadingAnalytics] = useState(false);
    const [hoveredBarIndex, setHoveredBarIndex] = useState(null);

    // Pagination State
    const [tenantsPage, setTenantsPage] = useState(1);
    const [tenantsPerPage, setTenantsPerPage] = useState(10);
    const [leadsPage, setLeadsPage] = useState(1);
    const [leadsPerPage, setLeadsPerPage] = useState(10);
    const [ticketsPage, setTicketsPage] = useState(1);
    const [ticketsPerPage, setTicketsPerPage] = useState(10);
    const [ticketFilter, setTicketFilter] = useState('all'); // 'all', 'open', 'in_progress', 'resolved', 'closed'

    // Onboarding & Approval Queue State
    const [onboardingRequests, setOnboardingRequests] = useState([]);
    const [sentInvitations, setSentInvitations] = useState([]);
    const [activeAppsSubTab, setActiveAppsSubTab] = useState('submitted'); // 'submitted' | 'invitations'
    const [requestsPage, setRequestsPage] = useState(1);
    const [requestsPerPage, setRequestsPerPage] = useState(10);
    const [invitesPage, setInvitesPage] = useState(1);
    const [invitesPerPage, setInvitesPerPage] = useState(10);
    const [resendingInviteId, setResendingInviteId] = useState(null);
    const [requestFilter, setRequestFilter] = useState('all'); // 'all', 'pending_approval', 'approved', 'rejected'
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteForm, setInviteForm] = useState({
        email: '',
        businessName: '',
        ownerName: '',
        phone: '',
        plan: 'free_trial'
    });
    const [isGeneratingInvite, setIsGeneratingInvite] = useState(false);
    const [generatedInviteLink, setGeneratedInviteLink] = useState('');
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [approvingRequest, setApprovingRequest] = useState(null);
    const [approvePlan, setApprovePlan] = useState('free_trial');
    const [isApproving, setIsApproving] = useState(false);

    // Cafe Explore Analytics State
    const [showExploreModal, setShowExploreModal] = useState(false);
    const [exploreCafe, setExploreCafe] = useState(null);
    const [exploreData, setExploreData] = useState(null);
    const [loadingExplore, setLoadingExplore] = useState(false);
    const [exploreTimeRange, setExploreTimeRange] = useState('7d');

    // Modals
    const [showOnboardModal, setShowOnboardModal] = useState(false);
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [editingUserTenant, setEditingUserTenant] = useState(null);
    const [editUserForm, setEditUserForm] = useState({
        cafeName: '',
        adminName: '',
        email: '',
        phone: '',
        password: '',
        operatingMode: 'dine_in',
        sendEmailNotification: false
    });
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [editUserActiveTab, setEditUserActiveTab] = useState('profile'); // 'profile' | 'plan'
    const [planDropdownOpen, setPlanDropdownOpen] = useState(false);
    const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
    const [isSavingUser, setIsSavingUser] = useState(false);
    const [showResetResultModal, setShowResetResultModal] = useState(false);
    const [resetResultInfo, setResetResultInfo] = useState(null);
    const [showPlanModal, setShowPlanModal] = useState(false);
    const [customEndDateVal, setCustomEndDateVal] = useState('');
    const [activationModeVal, setActivationModeVal] = useState('queue'); // 'queue' or 'overwrite'
    const [selectedOperatingMode, setSelectedOperatingMode] = useState('dine_in');
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [deactivateModalTenant, setDeactivateModalTenant] = useState(null);
    const [deactivateMode, setDeactivateMode] = useState('immediate');
    const [deactivationDateVal, setDeactivationDateVal] = useState('');
    const [isDeactivating, setIsDeactivating] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        type: 'danger', // 'danger' | 'warning'
        title: '',
        message: '',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        onConfirm: () => { },
        loading: false
    });
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [viewingScreenshot, setViewingScreenshot] = useState(null);

    const [editingTenant, setEditingTenant] = useState(null);
    const [historyTenant, setHistoryTenant] = useState(null);
    const [tenantHistoryLogs, setTenantHistoryLogs] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    // Onboarding Form State
    const [onboardForm, setOnboardForm] = useState({
        businessName: '',
        adminName: '',
        email: '',
        password: '',
        phone: '',
        address: '',
        logo: '',
        plan: 'starter',
        customPrice: 499,
        operatingMode: 'dine_in'
    });
    const [isOnboarding, setIsOnboarding] = useState(false);
    const [onboardCustomAddons, setOnboardCustomAddons] = useState([]);

    // Plan Management Form State
    const [selectedPlan, setSelectedPlan] = useState('starter');
    const [customPriceVal, setCustomPriceVal] = useState(499);
    const [planModalCustomAddons, setPlanModalCustomAddons] = useState([]);
    const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
    const [isUpdatingTicket, setIsUpdatingTicket] = useState(false);
    const [ticketAdminNotes, setTicketAdminNotes] = useState('');

    // Stats
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalOrders: 0,
        activesubs: 0,
        expiringSoonCount: 0,
        openTicketsCount: 0
    });

    const fetchTenantsAndLeads = async (silent = false) => {
        if (user?.role !== 'super_admin') return;

        try {
            const token = localStorage.getItem('token');
            const [tenantsRes, leadsRes, ticketsRes, requestsRes, invitesRes] = await Promise.allSettled([
                axios.get(`${API}/tenants`, { headers: { 'x-auth-token': token } }),
                axios.get(`${API}/leads`, { headers: { 'x-auth-token': token } }),
                axios.get(`${API}/tickets/all`, { headers: { 'x-auth-token': token } }),
                axios.get(`${API}/tenants/onboarding-requests`, { headers: { 'x-auth-token': token } }),
                axios.get(`${API}/tenants/onboarding-requests?type=invitations`, { headers: { 'x-auth-token': token } })
            ]);

            if (requestsRes.status === 'fulfilled') {
                const reqData = requestsRes.value.data;
                setOnboardingRequests(Array.isArray(reqData) ? reqData : []);
            }

            if (invitesRes.status === 'fulfilled') {
                const invData = invitesRes.value.data;
                setSentInvitations(Array.isArray(invData) ? invData : []);
            }

            if (tenantsRes.status === 'fulfilled') {
                const resTenants = tenantsRes.value.data;
                const fetchedTenants = Array.isArray(resTenants) ? resTenants : (resTenants?.tenants || []);
                setTenants(fetchedTenants);

                let active = 0;
                let revenue = 0;
                let orders = 0;
                let expiringSoon = 0;

                const now = new Date();

                fetchedTenants.forEach(t => {
                    const sub = t.subscription || {};
                    if (sub.isActive) active++;
                    revenue += Number(sub.price || 0);
                    orders += Number(sub.orderCount || 0);

                    if (sub.endDate) {
                        const daysLeft = Math.ceil((new Date(sub.endDate) - now) / (1000 * 60 * 60 * 24));
                        if (daysLeft >= 0 && daysLeft <= 3 && sub.isActive) {
                            expiringSoon++;
                        }
                    }
                });

                let openCount = 0;
                if (ticketsRes.status === 'fulfilled') {
                    const resTickets = ticketsRes.value.data;
                    const ticketsList = Array.isArray(resTickets) ? resTickets : (resTickets?.tickets || []);
                    setTickets(ticketsList);
                    openCount = ticketsList.filter(t => t.status === 'open' || t.status === 'in_progress').length;
                }

                setStats({
                    totalRevenue: revenue,
                    totalOrders: orders,
                    activesubs: active,
                    expiringSoonCount: expiringSoon,
                    openTicketsCount: openCount
                });
            }

            if (leadsRes.status === 'fulfilled') {
                const resData = leadsRes.value.data;
                const leadsList = Array.isArray(resData) ? resData : (resData?.leads || []);
                setLeads(leadsList);
            }

            if (!silent) setLoading(false);
        } catch (err) {
            console.error("Failed to fetch super admin data", err);
            if (!silent) setLoading(false);
        }
    };

    const fetchAnalyticsStats = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API}/analytics/stats`, {
                headers: { 'x-auth-token': token }
            });
            if (res.data?.success) {
                setAnalyticsStats(res.data);
            }
        } catch (err) {
            console.error("Failed to fetch analytics stats", err);
        }
    };

    const fetchActivities = async (page = 1, category = activityCategory, search = activitySearch) => {
        setLoadingAnalytics(true);
        try {
            const token = localStorage.getItem('token');
            const params = {
                page,
                limit: 12,
                category: category !== 'all' ? category : undefined,
                search: search.trim() ? search.trim() : undefined
            };
            const res = await axios.get(`${API}/analytics/activities`, {
                headers: { 'x-auth-token': token },
                params
            });
            if (res.data?.success) {
                setActivities(res.data.activities || []);
                setActivitiesTotal(res.data.pagination?.total || 0);
                setActivitiesPage(res.data.pagination?.page || 1);
                setActivitiesPages(res.data.pagination?.pages || 1);
            }
        } catch (err) {
            console.error("Failed to fetch activities", err);
        } finally {
            setLoadingAnalytics(false);
        }
    };

    useEffect(() => {
        fetchTenantsAndLeads();
        fetchAnalyticsStats();
        // Real-time polling for tickets every 10 seconds
        const pollTimer = setInterval(() => {
            fetchTenantsAndLeads(true);
        }, 10000);
        return () => clearInterval(pollTimer);
    }, [user]);

    useEffect(() => {
        if (activeTab === 'analytics') {
            fetchAnalyticsStats();
            fetchActivities(1, activityCategory, activitySearch);
        }
    }, [activeTab]);

    // Onboarding Invite & Approval Handlers
    const handleGenerateInvite = async (e) => {
        e.preventDefault();
        if (!inviteForm.email.trim()) {
            toast.error('Email is required to send invitation');
            return;
        }
        setIsGeneratingInvite(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post(`${API}/tenants/generate-invite`, inviteForm, {
                headers: { 'x-auth-token': token }
            });
            if (res.data?.success) {
                setGeneratedInviteLink(res.data.inviteLink);
                toast.success(`Invitation link generated & emailed to ${inviteForm.email}!`);
                fetchTenantsAndLeads(true);
            }
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to generate invitation');
        } finally {
            setIsGeneratingInvite(false);
        }
    };

    const handleApproveRequest = async () => {
        if (!approvingRequest) return;
        setIsApproving(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.put(`${API}/tenants/onboarding-requests/${approvingRequest._id}/approve`, {
                plan: approvePlan
            }, { headers: { 'x-auth-token': token } });

            if (res.data?.success) {
                toast.success(res.data.message || 'Cafe approved and onboarded successfully!');
                setShowApproveModal(false);
                setApprovingRequest(null);
                fetchTenantsAndLeads();
            }
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to approve application');
        } finally {
            setIsApproving(false);
        }
    };

    const handleRejectRequest = (request) => {
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: `Reject Application: ${request.businessName}`,
            message: `Are you sure you want to reject the application from ${request.email}? An official update email will be sent to the applicant.`,
            confirmText: 'Reject Application',
            cancelText: 'Cancel',
            loading: false,
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('token');
                    const res = await axios.put(`${API}/tenants/onboarding-requests/${request._id}/reject`, {
                        reason: 'Onboarding verification details could not be validated.'
                    }, { headers: { 'x-auth-token': token } });

                    toast.success(res.data?.message || 'Application rejected.');
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    fetchTenantsAndLeads();
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Failed to reject application');
                }
            }
        });
    };

    // Resend Invitation Email
    const handleResendInvite = async (invite) => {
        try {
            setResendingInviteId(invite._id);
            const token = localStorage.getItem('token');
            const res = await axios.post(`${API}/tenants/onboarding-requests/${invite._id}/resend-invite`, {}, {
                headers: { 'x-auth-token': token }
            });
            toast.success(res.data?.message || `Invitation re-dispatched to ${invite.email}`);
        } catch (err) {
            console.error('Resend error:', err);
            toast.error(err.response?.data?.error || 'Failed to resend invitation email');
        } finally {
            setResendingInviteId(null);
        }
    };

    // Revoke / Delete Sent Invitation
    const handleRevokeInvite = (invite) => {
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: `Revoke Invitation?`,
            message: `Are you sure you want to revoke the invitation link sent to "${invite.email}"? The cafe owner will no longer be able to use this link.`,
            confirmText: 'Yes, Revoke',
            cancelText: 'Cancel',
            loading: false,
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('token');
                    await axios.delete(`${API}/tenants/onboarding-requests/${invite._id}`, {
                        headers: { 'x-auth-token': token }
                    });
                    toast.success('Invitation revoked successfully');
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    fetchTenantsAndLeads();
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Failed to revoke invitation');
                }
            }
        });
    };

    // Delete Submitted Onboarding Application (and any associated registered Cafe/User accounts)
    const handleDeleteApplication = (req) => {
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: `Delete Application for "${req.businessName || req.email}"?`,
            message: `Are you sure you want to permanently delete this application? Any associated registered cafe and user accounts will also be permanently deleted from the platform. This action cannot be undone.`,
            confirmText: 'Yes, Delete Permanently',
            cancelText: 'Cancel',
            loading: false,
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('token');
                    await axios.delete(`${API}/tenants/onboarding-requests/${req._id}`, {
                        headers: { 'x-auth-token': token }
                    });
                    toast.success('Application and matching user records deleted');
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    fetchTenantsAndLeads();
                } catch (err) {
                    console.error('Delete application error:', err);
                    toast.error(err.response?.data?.error || 'Failed to delete application');
                    setConfirmModal(prev => ({ ...prev, loading: false }));
                }
            }
        });
    };

    // Copy Invite Link to Clipboard
    const handleCopyInviteLink = (inviteToken) => {
        if (!inviteToken) return;
        const url = `${window.location.origin}/register?invite=${inviteToken}`;
        navigator.clipboard.writeText(url);
        toast.success('Invitation link copied to clipboard!');
    };

    const handleOpenEditUserModal = (tenant) => {
        setEditingUserTenant(tenant);
        const sub = tenant.subscription || {};
        const planKey = (sub.plan || 'starter').toLowerCase();
        const mappedPlan = ['1_month', '6_months', '1_year', 'pro'].includes(planKey) ? 'pro' : planKey;
        const defaultPrice = mappedPlan === 'growth' ? 799 : mappedPlan === 'pro' ? 999 : mappedPlan === 'free_trial' ? 0 : 499;
        const currentAddons = Array.isArray(sub.customAddons) ? sub.customAddons : [];

        setEditUserForm({
            cafeName: tenant.name || '',
            adminName: tenant.adminName || tenant.ownerName || '',
            email: tenant.adminEmail || tenant.email || '',
            phone: tenant.adminPhone || tenant.phone || '',
            password: '',
            sendEmailNotification: false,
            enableCustomerOtp: tenant.settings?.enableCustomerOtp !== false,
            plan: mappedPlan,
            customPrice: sub.price !== undefined ? sub.price : defaultPrice,
            customEndDate: '',
            activationMode: 'queue',
            customAddons: currentAddons,
            trialFeatureMode: (mappedPlan === 'free_trial' && currentAddons.length > 0) ? 'custom' : 'all'
        });
        setShowEditPassword(false);
        setEditUserActiveTab('profile');
        setPlanDropdownOpen(false);
        setIsSendingResetEmail(false);
        setShowEditUserModal(true);
    };

    const handleSaveEditUser = async (e) => {
        e.preventDefault();
        if (!editUserForm.cafeName.trim() || !editUserForm.email.trim()) {
            toast.error('Cafe name and Email address are required');
            return;
        }
        if (editUserForm.phone && !/^[0-9]{10}$/.test(editUserForm.phone.trim())) {
            toast.error('Mobile number must be exactly 10 digits');
            return;
        }
        if (editUserForm.password && editUserForm.password.trim().length < 6) {
            toast.error('Password must be at least 6 characters long');
            return;
        }

        setIsSavingUser(true);
        try {
            const { sharedToken } = getSharedAuth();
            const token = sharedToken || localStorage.getItem('token');
            const payload = {
                cafeName: editUserForm.cafeName,
                adminName: editUserForm.adminName,
                email: editUserForm.email,
                phone: editUserForm.phone,
                password: editUserForm.password,
                sendEmailNotification: editUserForm.sendEmailNotification,
                enableCustomerOtp: editUserForm.enableCustomerOtp,
                plan: editUserForm.plan,
                customPrice: editUserForm.customPrice,
                customEndDate: editUserForm.customEndDate || undefined,
                activationMode: editUserForm.activationMode || 'queue',
                customAddons: editUserForm.plan === 'custom'
                    ? editUserForm.customAddons
                    : (editUserForm.plan === 'free_trial' && editUserForm.trialFeatureMode === 'custom')
                        ? editUserForm.customAddons
                        : []
            };

            const res = await axios.put(`${API}/tenants/${editingUserTenant._id}/account`, payload, {
                headers: { 'x-auth-token': token, 'Authorization': `Bearer ${token}` }
            });
            toast.success(res.data?.message || 'Cafe, plan, and user details updated successfully!');
            setShowEditUserModal(false);
            setEditingUserTenant(null);
            fetchTenantsAndLeads();
        } catch (err) {
            console.error('Save edit user error:', err);
            toast.error(err.response?.data?.error || 'Failed to update user details');
        } finally {
            setIsSavingUser(false);
        }
    };

    const handleSendResetPasswordEmail = async (tenant) => {
        const targetEmail = (editUserForm.email && editUserForm.email.trim()) || tenant.adminEmail || tenant.email;
        const targetCafeName = (editUserForm.cafeName && editUserForm.cafeName.trim()) || tenant.name;

        // Strict email regex validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!targetEmail || !emailRegex.test(targetEmail)) {
            toast.error('Please enter a valid email address (e.g. name@domain.com)');
            return;
        }

        const confirmMsg = `Dispatch secure password reset link to ${targetEmail} for "${targetCafeName}"?`;
        if (!window.confirm(confirmMsg)) return;

        setIsSendingResetEmail(true);
        const toastId = toast.loading(`Dispatching reset link to ${targetEmail}...`);
        try {
            const { sharedToken } = getSharedAuth();
            const token = sharedToken || localStorage.getItem('token');
            const res = await axios.post(`${API}/tenants/${tenant._id}/send-reset-password`, {
                email: editUserForm.email ? editUserForm.email.trim() : undefined,
                adminName: editUserForm.adminName ? editUserForm.adminName.trim() : undefined,
                cafeName: editUserForm.cafeName ? editUserForm.cafeName.trim() : undefined,
                password: editUserForm.password ? editUserForm.password.trim() : undefined
            }, {
                headers: { 'x-auth-token': token, 'Authorization': `Bearer ${token}` }
            });

            toast.dismiss(toastId);
            toast.success(`Password reset link dispatched to ${targetEmail}!`, { duration: 5000 });

            fetchTenantsAndLeads();
        } catch (err) {
            toast.dismiss(toastId);
            console.error('Reset password email error:', err);
            toast.error(err.response?.data?.error || 'Failed to dispatch reset link email');
        } finally {
            setIsSendingResetEmail(false);
        }
    };

    const handleGeneratePassword = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let rand = '';
        for (let i = 0; i < 6; i++) {
            rand += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const genPass = `Dine#${rand}`;
        setEditUserForm(prev => ({ ...prev, password: genPass, sendEmailNotification: true }));
        setShowEditPassword(true);
        toast.success(`Generated: ${genPass}`);
    };

    const handleExploreCafe = async (tenant) => {
        setExploreCafe(tenant);
        setShowExploreModal(true);
        setLoadingExplore(true);
        setExploreData(null);
        try {
            const { token: sharedToken } = getSharedAuth();
            const token = sharedToken || localStorage.getItem('token');
            const res = await axios.get(`${API}/tenants/${tenant._id}/explore-analytics`, {
                headers: { 'x-auth-token': token, 'Authorization': `Bearer ${token}` }
            });
            if (res.data?.success) {
                setExploreData(res.data);
            }
        } catch (err) {
            console.error('Explore analytics error:', err);
            toast.error(err.response?.data?.error || 'Failed to load cafe analytics');
        } finally {
            setLoadingExplore(false);
        }
    };

    const handleTabChange = (tab) => {
        if (tab === activeTab) return;
        setActiveTab(tab);
        if (tab === 'businesses' || tab === 'inquiries' || tab === 'tickets') {
            setLoading(true);
            fetchTenantsAndLeads();
        } else if (tab === 'analytics') {
            fetchAnalyticsStats();
            fetchActivities(1, activityCategory, activitySearch);
        }
    };

    const formatActivityTime = (isoDate) => {
        if (!isoDate) return '—';
        try {
            const d = new Date(isoDate);
            return d.toLocaleString('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return '—';
        }
    };

    const getPageFriendlyTitle = (path = '') => {
        if (path === '/' || path === '') return 'Homepage & Hero Showcase';
        if (path.startsWith('/menu')) return 'Interactive QR Menu';
        if (path.startsWith('/pricing')) return 'Subscription Pricing & Plans';
        if (path.startsWith('/demo') || path.startsWith('/lead')) return 'Schedule Live Demo';
        if (path.startsWith('/super-admin')) return 'SuperAdmin Platform Console';
        if (path.startsWith('/admin')) return 'Cafe Management POS';
        if (path.startsWith('/order-status')) return 'Live Order Tracking';
        return path;
    };

    const handleUpdateTicketStatus = async (ticketId, newStatus, adminNotes) => {
        try {
            setIsUpdatingTicket(true);
            const token = localStorage.getItem('token');
            const res = await axios.put(`${API}/tickets/${ticketId}/status`, {
                status: newStatus,
                adminNotes: adminNotes !== undefined ? adminNotes : ticketAdminNotes
            }, {
                headers: { 'x-auth-token': token }
            });

            toast.success(`Ticket status updated to ${newStatus.toUpperCase()}`);
            setTickets(prev => prev.map(t => t._id === ticketId ? { ...t, status: newStatus, adminNotes: adminNotes !== undefined ? adminNotes : ticketAdminNotes } : t));
            if (selectedTicket?._id === ticketId) {
                setSelectedTicket(prev => ({ ...prev, status: newStatus, adminNotes: adminNotes !== undefined ? adminNotes : ticketAdminNotes }));
            }
        } catch (err) {
            console.error('Update ticket status error:', err);
            toast.error(err.response?.data?.error || 'Failed to update ticket status');
        } finally {
            setIsUpdatingTicket(false);
        }
    };

    // Handle Logo Image Upload via File Reader
    const handleLogoUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('Logo image must be under 5MB');
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setOnboardForm(prev => ({ ...prev, logo: reader.result }));
                toast.success('Logo selected!');
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle Onboard Submission
    const handleOnboardSubmit = async (e) => {
        if (onboardForm.phone && !/^[0-9]{10}$/.test(onboardForm.phone.trim())) {
            toast.error("Mobile number must be exactly 10 digits");
            return;
        }

        setIsOnboarding(true);

        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API}/tenants/onboard`, {
                ...onboardForm,
                customAddons: onboardCustomAddons
            }, {
                headers: { 'x-auth-token': token }
            });

            toast.success(`Cafe "${onboardForm.businessName}" onboarded successfully!`);
            setShowOnboardModal(false);
            setOnboardCustomAddons([]);
            setOnboardForm({
                businessName: '',
                adminName: '',
                email: '',
                password: '',
                phone: '',
                address: '',
                logo: '',
                plan: 'starter',
                customPrice: 499,
                operatingMode: 'dine_in'
            });
            fetchTenantsAndLeads();
        } catch (err) {
            console.error("Onboarding error:", err);
            toast.error(err.response?.data?.error || "Failed to onboard cafe");
        } finally {
            setIsOnboarding(false);
        }
    };

    // Handle Activate Plan
    const handleActivatePlan = async (e) => {
        e.preventDefault();
        if (!editingTenant) return;
        setIsUpdatingPlan(true);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.put(`${API}/tenants/${editingTenant._id}/subscription`, {
                plan: selectedPlan,
                customPrice: customPriceVal,
                customEndDate: customEndDateVal || undefined,
                activationMode: activationModeVal,
                customAddons: planModalCustomAddons,
                operatingMode: selectedOperatingMode
            }, {
                headers: { 'x-auth-token': token }
            });

            toast.success(res.data?.subscriptionMessage || `Plan updated for ${editingTenant.name}`);
            setTenants(prev => prev.map(t => t._id === editingTenant._id ? {
                ...t,
                operatingMode: selectedOperatingMode,
                settings: { ...(t.settings || {}), operatingMode: selectedOperatingMode },
                subscription: {
                    ...(t.subscription || {}),
                    plan: selectedPlan,
                    price: customPriceVal,
                    customAddons: planModalCustomAddons
                }
            } : t));
            setShowPlanModal(false);
            setEditingTenant(null);
            fetchTenantsAndLeads();
        } catch (err) {
            console.error(err);
            toast.error("Failed to activate plan");
        } finally {
            setIsUpdatingPlan(false);
        }
    };

    // Pro-rata refund calculator for any subscription or history log
    const calculateRefundDetails = (subOrLog) => {
        if (!subOrLog) return { remainingDays: 0, usedDays: 0, totalDays: 0, refundAmount: 0, dailyRate: 0 };

        if (subOrLog.refundAmount !== undefined && subOrLog.remainingDays !== undefined && subOrLog.refundAmount > 0) {
            return {
                remainingDays: subOrLog.remainingDays,
                usedDays: subOrLog.usedDays || 0,
                totalDays: subOrLog.totalDays || 0,
                refundAmount: subOrLog.refundAmount,
                dailyRate: subOrLog.dailyRate || 0
            };
        }

        const actionDate = subOrLog.actionDate ? new Date(subOrLog.actionDate) : new Date();
        const start = subOrLog.startDate ? new Date(subOrLog.startDate) : actionDate;
        const end = subOrLog.endDate ? new Date(subOrLog.endDate) : actionDate;
        const price = Number(subOrLog.price) || 0;

        const totalDurationMs = Math.max(0, end.getTime() - start.getTime());
        const totalDays = Math.max(1, Math.ceil(totalDurationMs / (1000 * 60 * 60 * 24)));

        const remainingMs = Math.max(0, end.getTime() - actionDate.getTime());
        const remainingDays = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));
        const usedDays = Math.max(0, totalDays - remainingDays);

        const dailyRate = price > 0 ? (price / totalDays) : 0;
        const refundAmount = remainingDays > 0 && price > 0 ? Math.round(dailyRate * remainingDays) : 0;

        return {
            remainingDays,
            usedDays,
            totalDays,
            refundAmount,
            dailyRate: Math.round(dailyRate * 100) / 100
        };
    };

    // Handle Deactivate Plan / Set In-between Life (Half Payment)
    const handleDeactivatePlan = (tenant) => {
        if (!tenant) return;
        setDeactivateModalTenant(tenant);
        setDeactivateMode('immediate');
        setDeactivationDateVal('');
    };

    const handleSubmitDeactivate = async () => {
        if (!deactivateModalTenant) return;
        setIsDeactivating(true);
        try {
            const token = localStorage.getItem('token');
            const payload = {
                mode: deactivateMode,
                deactivationDate: deactivateMode === 'scheduled' ? deactivationDateVal : undefined
            };
            const res = await axios.put(`${API}/tenants/${deactivateModalTenant._id}/deactivate-subscription`, payload, {
                headers: { 'x-auth-token': token }
            });

            toast.success(res.data?.message || 'Subscription status updated successfully');
            if (deactivateMode === 'scheduled' && deactivationDateVal) {
                const targetEnd = new Date(deactivationDateVal + 'T23:59:59');
                setTenants(prev => prev.map(t => t._id === deactivateModalTenant._id ? {
                    ...t,
                    subscription: {
                        ...(t.subscription || {}),
                        endDate: targetEnd,
                        isActive: true
                    }
                } : t));
            } else {
                setTenants(prev => prev.map(t => t._id === deactivateModalTenant._id ? {
                    ...t,
                    subscription: {
                        ...(t.subscription || {}),
                        isActive: false
                    }
                } : t));
            }
            setDeactivateModalTenant(null);
            if (showPlanModal) setShowPlanModal(false);
            fetchTenantsAndLeads();
        } catch (err) {
            console.error('Deactivation error:', err);
            toast.error(err.response?.data?.error || 'Failed to update deactivation');
        } finally {
            setIsDeactivating(false);
        }
    };

    // View Subscription History
    const handleViewHistory = async (tenant) => {
        setHistoryTenant(tenant);
        setShowHistoryModal(true);
        setLoadingHistory(true);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API}/tenants/${tenant._id}/subscription-history`, {
                headers: { 'x-auth-token': token }
            });
            setTenantHistoryLogs(res.data.history || []);
        } catch (err) {
            console.error(err);
            setTenantHistoryLogs([...(tenant.subscriptionHistory || [])].reverse());
        } finally {
            setLoadingHistory(false);
        }
    };

    // Revoke a queued (WAITING) plan or deactivate active plan directly from Subscription History
    const handleRevokePlanFromHistory = (log, isActiveRow) => {
        if (!historyTenant) return;
        const tenantId = historyTenant._id;
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: isActiveRow ? `Deactivate "${log.plan}"?` : `Revoke Queued "${log.plan}"?`,
            message: isActiveRow
                ? `This will immediately deactivate the active "${log.plan}" plan for "${historyTenant.name}".`
                : `This will remove the queued "${log.plan}" plan from "${historyTenant.name}" so it will never auto-activate.`,
            confirmText: isActiveRow ? 'Yes, Deactivate' : 'Yes, Revoke Plan',
            cancelText: 'Cancel',
            onConfirm: async () => {
                try {
                    const token = localStorage.getItem('token');
                    if (isActiveRow) {
                        const res = await axios.put(
                            `${API}/tenants/${tenantId}/deactivate-subscription`,
                            { mode: 'immediate' },
                            { headers: { 'x-auth-token': token } }
                        );
                        toast.success(res.data?.message || 'Plan deactivated successfully');
                        if (res.data?.tenant) {
                            setHistoryTenant(res.data.tenant);
                            setTenants(prev => prev.map(t => t._id === tenantId ? res.data.tenant : t));
                        }
                        await handleViewHistory(res.data?.tenant || historyTenant);
                    } else {
                        const res = await axios.put(
                            `${API}/tenants/${tenantId}/revoke-queued-subscription`,
                            {
                                plan: log.plan,
                                startDate: log.startDate,
                                endDate: log.endDate
                            },
                            { headers: { 'x-auth-token': token } }
                        );
                        toast.success(res.data?.message || 'Queued plan revoked successfully');
                        if (res.data?.history) {
                            setTenantHistoryLogs(res.data.history);
                        }
                        if (res.data?.tenant) {
                            setHistoryTenant(res.data.tenant);
                            setTenants(prev => prev.map(t => t._id === tenantId ? res.data.tenant : t));
                        }
                    }
                } catch (err) {
                    toast.error(err.response?.data?.error || 'Failed to revoke plan');
                }
            }
        });
    };

    // Handle Delete Tenant with Custom UI Popup
    const handleDeleteTenant = (id, name) => {
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: `Delete "${name}"?`,
            message: `WARNING: Are you sure you want to permanently delete "${name}"? All menu items, active orders, and staff accounts will be permanently removed. This action cannot be undone.`,
            confirmText: 'Yes, Delete Permanently',
            cancelText: 'Cancel',
            onConfirm: () => executeDeleteTenant(id)
        });
    };

    const executeDeleteTenant = async (id) => {
        try {
            setConfirmModal(prev => ({ ...prev, loading: true }));
            const token = localStorage.getItem('token');
            await axios.delete(`${API}/tenants/${id}`, {
                headers: { 'x-auth-token': token }
            });
            toast.success("Business deleted successfully");
            setConfirmModal(prev => ({ ...prev, isOpen: false, loading: false }));
            fetchTenantsAndLeads();
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete business");
            setConfirmModal(prev => ({ ...prev, loading: false }));
        }
    };

    // Handle Delete Lead with Custom UI Popup
    const handleDeleteLead = (id, name = 'this lead') => {
        setConfirmModal({
            isOpen: true,
            type: 'danger',
            title: `Delete Lead Inquiry?`,
            message: `Are you sure you want to permanently remove the inquiry from "${name}"?`,
            confirmText: 'Delete Lead',
            cancelText: 'Cancel',
            onConfirm: () => executeDeleteLead(id)
        });
    };

    const executeDeleteLead = async (id) => {
        try {
            setConfirmModal(prev => ({ ...prev, loading: true }));
            const token = localStorage.getItem('token');
            await axios.delete(`${API}/leads/${id}`, {
                headers: { 'x-auth-token': token }
            });
            toast.success("Lead inquiry deleted");
            setConfirmModal(prev => ({ ...prev, isOpen: false, loading: false }));
            fetchTenantsAndLeads();
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete lead inquiry");
            setConfirmModal(prev => ({ ...prev, loading: false }));
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className={styles.adminWrapper}>
            <Toaster position="top-right" />

            {/* COLLAPSIBLE SIDEBAR */}
            <aside className={`${styles.sidebar} ${sidebarCollapsed ? styles.sidebarCollapsed : ''}`}>
                <div>
                    <div className={styles.sidebarHeader}>
                        <div className={styles.sidebarBrand} title="DineviQ Super Admin Console">
                            <div className={styles.brandLogoWrap}>
                                <img
                                    src="/logos/logo-without-bg.png"
                                    alt="DineviQ"
                                    className={styles.brandLogoImg}
                                    onError={(e) => {
                                        if (e.target.src.includes('logo-without-bg.png')) {
                                            e.target.src = '/logo.png';
                                        } else {
                                            e.target.style.display = 'none';
                                            if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                        }
                                    }}
                                />
                                <div className={styles.brandIconFallback} style={{ display: 'none' }}>
                                    DQ
                                </div>
                            </div>
                            {!sidebarCollapsed && (
                                <div className={styles.brandTextGroup}>
                                    <div className={styles.brandTitleRow}>
                                        <span className={styles.brandName}>DINEVIQ</span>
                                        <span className={styles.superAdminBadge}>Super Admin</span>
                                    </div>
                                    <span className={styles.brandSubtext}>Platform Console</span>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            className={styles.collapseToggleBtn}
                            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                            title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                        >
                            {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                        </button>
                    </div>

                    <nav className={styles.sidebarNav}>
                        <button
                            type="button"
                            className={`${styles.navItem} ${activeTab === 'businesses' ? styles.activeNavItem : ''}`}
                            onClick={() => handleTabChange('businesses')}
                            title="Registered Cafes"
                        >
                            <Building size={16} />
                            {!sidebarCollapsed && <span>Registered Cafes ({tenants.length})</span>}
                        </button>

                        <button
                            type="button"
                            className={`${styles.navItem} ${activeTab === 'onboarding' ? styles.activeNavItem : ''}`}
                            onClick={() => handleTabChange('onboarding')}
                            title="Onboarding Applications"
                        >
                            <UserCheck size={16} color={onboardingRequests.filter(r => r.status === 'pending_approval').length > 0 ? '#10b981' : undefined} />
                            {!sidebarCollapsed && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                    <span>Applications ({onboardingRequests.length})</span>
                                    {onboardingRequests.filter(r => r.status === 'pending_approval').length > 0 && (
                                        <span style={{ background: '#059669', color: '#fff', fontSize: '9px', fontWeight: 700, padding: '1px 6px', borderRadius: '100px', marginLeft: 4 }}>
                                            {onboardingRequests.filter(r => r.status === 'pending_approval').length} NEW
                                        </span>
                                    )}
                                </div>
                            )}
                        </button>

                        <button
                            type="button"
                            className={`${styles.navItem} ${activeTab === 'inquiries' ? styles.activeNavItem : ''}`}
                            onClick={() => handleTabChange('inquiries')}
                            title="Demo Inquiries"
                        >
                            <Users size={16} />
                            {!sidebarCollapsed && <span>Demo Leads ({leads.length})</span>}
                        </button>

                        <button
                            type="button"
                            className={`${styles.navItem} ${activeTab === 'tickets' ? styles.activeNavItem : ''}`}
                            onClick={() => handleTabChange('tickets')}
                            title="Support & Issue Tickets"
                        >
                            <ShieldAlert size={16} color={tickets.filter(t => t.status === 'open').length > 0 ? '#ef4444' : undefined} />
                            {!sidebarCollapsed && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                    <span>Issue Tickets ({tickets.length})</span>
                                    {tickets.filter(t => t.status === 'open').length > 0 && (
                                        <span style={{ background: '#ef4444', color: '#fff', fontSize: '9px', fontWeight: 600, padding: '1px 5px', borderRadius: '100px', marginLeft: 4 }}>
                                            {tickets.filter(t => t.status === 'open').length} NEW
                                        </span>
                                    )}
                                </div>
                            )}
                        </button>

                        <button
                            type="button"
                            className={`${styles.navItem} ${activeTab === 'analytics' ? styles.activeNavItem : ''}`}
                            onClick={() => handleTabChange('analytics')}
                            title="Traffic & User Activities"
                        >
                            <Activity size={16} color={activeTab === 'analytics' ? '#4f46e5' : '#059669'} />
                            {!sidebarCollapsed && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                    <span>Traffic & Activities</span>
                                    <span style={{
                                        background: '#ecfdf5',
                                        color: '#059669',
                                        border: '1px solid #a7f3d0',
                                        fontSize: '9px',
                                        fontWeight: 600,
                                        padding: '1px 5px',
                                        borderRadius: '100px',
                                        marginLeft: 4
                                    }}>
                                        LIVE
                                    </span>
                                </div>
                            )}
                        </button>
                    </nav>
                </div>

                <div style={{ padding: '0.75rem' }}>
                    <button
                        type="button"
                        onClick={() => setShowLogoutModal(true)}
                        className={styles.logoutBtn}
                        style={{ width: '100%', justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}
                        title="Sign Out"
                    >
                        <LogOut size={15} />
                        {!sidebarCollapsed && <span>Sign Out</span>}
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className={styles.mainArea}>

                {/* TOP HEADER BAR */}
                <header className={styles.navbar}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <h2 className={styles.navTitle}>
                            {activeTab === 'analytics' ? 'Analytics & Telemetry' : 'Platform Operations'}
                        </h2>
                    </div>

                    <div className={styles.navActions}>
                        <button
                            type="button"
                            onClick={() => setShowOnboardModal(true)}
                            className={styles.addBtn}
                        >
                            <Plus size={15} /> Onboard New Cafe
                        </button>
                    </div>
                </header>

                <div className={styles.content}>

                    {/* STATS CARDS */}
                    {activeTab !== 'analytics' && (
                        <div className={styles.statsGrid}>
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: 0.03 }}
                                className={`${styles.statCard} ${styles.statCardBlue}`}
                            >
                                <div className={`${styles.iconBox} ${styles.blueIcon}`}>
                                    <Building size={16} />
                                </div>
                                <div className={styles.statInfo}>
                                    <h3>Total Cafes</h3>
                                    <p className={styles.statValue}>{tenants.length}</p>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: 0.06 }}
                                className={`${styles.statCard} ${styles.statCardGreen}`}
                            >
                                <div className={`${styles.iconBox} ${styles.greenIcon}`}>
                                    <CreditCard size={16} />
                                </div>
                                <div className={styles.statInfo}>
                                    <h3>Active Plans</h3>
                                    <p className={styles.statValue}>{stats.activesubs}</p>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: 0.09 }}
                                className={`${styles.statCard} ${styles.statCardPurple}`}
                            >
                                <div className={`${styles.iconBox} ${styles.purpleIcon}`}>
                                    <BarChart3 size={16} />
                                </div>
                                <div className={styles.statInfo}>
                                    <h3>Total Platform Revenue</h3>
                                    <p className={styles.statValue}>₹{stats.totalRevenue.toLocaleString('en-IN')}</p>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: 0.12 }}
                                className={`${styles.statCard} ${styles.statCardAmber}`}
                                style={{ borderColor: stats.expiringSoonCount > 0 ? '#f59e0b' : undefined }}
                            >
                                <div className={`${styles.iconBox} ${styles.amberIcon}`}>
                                    <AlertTriangle size={16} />
                                </div>
                                <div className={styles.statInfo}>
                                    <h3>Expiring in ≤ 3 Days</h3>
                                    <p className={styles.statValue} style={{ color: stats.expiringSoonCount > 0 ? '#d97706' : undefined }}>
                                        {stats.expiringSoonCount}
                                    </p>
                                </div>
                            </motion.div>
                        </div>
                    )}

                    {/* EXPIRING SOON WARNING BANNER */}
                    {activeTab !== 'analytics' && stats.expiringSoonCount > 0 && (
                        <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', padding: '6px 12px', borderRadius: '8px', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: 8, color: '#92400e', fontSize: '12px', fontWeight: 500 }}>
                            <AlertTriangle size={15} color="#d97706" />
                            <span>
                                <strong>Alert:</strong> {stats.expiringSoonCount} cafe subscription(s) expire within 3 days.
                            </span>
                        </div>
                    )}

                    {/* SECTION 1: REGISTERED CAFES */}
                    <AnimatePresence mode="wait">
                        {activeTab === 'businesses' && (
                            <motion.div
                                key="businesses"
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {(() => {
                                    const totalTenantsPages = Math.max(1, Math.ceil(tenants.length / tenantsPerPage));
                                    const paginatedTenants = tenants.slice((tenantsPage - 1) * tenantsPerPage, tenantsPage * tenantsPerPage);

                                    return (
                                        <div className={styles.tableSection}>
                                            <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <h2>Registered Cafes ({tenants.length})</h2>
                                                </div>

                                            </div>

                                            <div className={styles.tableWrapper}>
                                                <table className={styles.table}>
                                                    <thead>
                                                        <tr>
                                                            <th>Cafe & Owner</th>
                                                            <th>Contact</th>
                                                            <th>Current Plan</th>
                                                            <th>Status</th>
                                                            <th>Expiry Date</th>
                                                            <th>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loading ? (
                                                            <TableRowSkeleton rows={5} cols={6} />
                                                        ) : paginatedTenants.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                                                                    No cafes registered yet.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            paginatedTenants.map((tenant, idx) => {
                                                                const sub = tenant.subscription || {};
                                                                const now = new Date();
                                                                const endDate = sub.endDate ? new Date(sub.endDate) : null;
                                                                const daysLeft = endDate ? Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)) : null;

                                                                const isExpiring3Days = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3 && sub.isActive;
                                                                const isExpired = endDate && endDate < now;

                                                                return (
                                                                    <motion.tr
                                                                        key={tenant._id}
                                                                        initial={{ opacity: 0, y: 8 }}
                                                                        animate={{ opacity: 1, y: 0 }}
                                                                        transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.3) }}
                                                                    >
                                                                        <td>
                                                                            <div className={styles.tenantName}>{tenant.name}</div>
                                                                            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                                                                                {tenant.adminName || tenant.ownerName || 'Admin'}
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <div style={{ color: '#0f172a', fontWeight: 600, fontSize: '12px' }}>{tenant.email}</div>
                                                                            <div style={{ color: '#64748b', fontSize: '11px' }}>{tenant.phone || '—'}</div>
                                                                        </td>
                                                                        <td>
                                                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                                                <span className={`${styles.badge} ${styles.planBadge}`}>
                                                                                    {sub.plan ? sub.plan.replace('_', ' ').toUpperCase() : 'NO PLAN'}
                                                                                </span>
                                                                                <span style={{ fontSize: '11px', fontWeight: 600, color: '#334155' }}>
                                                                                    ₹{sub.price !== undefined ? Number(sub.price).toLocaleString('en-IN') : 0}
                                                                                </span>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            {!sub.isActive ? (
                                                                                <span className={styles.badge} style={{ background: '#fee2e2', color: '#dc2626' }}>
                                                                                    Deactivated
                                                                                </span>
                                                                            ) : isExpiring3Days ? (
                                                                                <span className={styles.badge} style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fcd34d' }}>
                                                                                    ⚠️ Expiring ({daysLeft}d)
                                                                                </span>
                                                                            ) : isExpired ? (
                                                                                <span className={styles.badge} style={{ background: '#fee2e2', color: '#dc2626' }}>
                                                                                    Expired
                                                                                </span>
                                                                            ) : (
                                                                                <span className={styles.badge} style={{ background: '#dcfce7', color: '#166534' }}>
                                                                                    Active ({daysLeft !== null ? `${daysLeft}d` : 'Unlimited'})
                                                                                </span>
                                                                            )}
                                                                        </td>
                                                                        <td style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                                                                            {endDate ? endDate.toLocaleDateString('en-IN') : 'N/A'}
                                                                        </td>
                                                                        <td>
                                                                            <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center' }}>
                                                                                <button
                                                                                    type="button"
                                                                                    className={styles.exploreBtn}
                                                                                    onClick={() => handleExploreCafe(tenant)}
                                                                                    title="Explore Cafe Revenue, Orders & Analytics"
                                                                                >
                                                                                    <Compass size={13} />
                                                                                </button>

                                                                                <button
                                                                                    type="button"
                                                                                    className={styles.editUserBtn}
                                                                                    onClick={() => handleOpenEditUserModal(tenant)}
                                                                                    title="Edit Cafe Details, Plan & Password"
                                                                                >
                                                                                    <Edit3 size={13} />
                                                                                </button>

                                                                                {sub.isActive ? (
                                                                                    <button
                                                                                        type="button"
                                                                                        className={styles.deactivateIconBtn}
                                                                                        onClick={() => handleDeactivatePlan(tenant)}
                                                                                        title="Deactivate Plan"
                                                                                    >
                                                                                        <PowerOff size={13} />
                                                                                    </button>
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        className={styles.activateIconBtn}
                                                                                        onClick={() => handleOpenEditUserModal(tenant)}
                                                                                        title="Activate / Configure Plan"
                                                                                    >
                                                                                        <Zap size={13} />
                                                                                    </button>
                                                                                )}

                                                                                <button
                                                                                    type="button"
                                                                                    className={styles.historyBtn}
                                                                                    onClick={() => handleViewHistory(tenant)}
                                                                                    title="View Plan History"
                                                                                >
                                                                                    <History size={13} />
                                                                                </button>

                                                                                <button
                                                                                    type="button"
                                                                                    className={styles.deleteBtn}
                                                                                    onClick={() => handleDeleteTenant(tenant._id, tenant.name)}
                                                                                    title="Delete Tenant"
                                                                                >
                                                                                    <Trash2 size={13} />
                                                                                </button>
                                                                            </div>
                                                                        </td>
                                                                    </motion.tr>
                                                                );
                                                            })
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* PAGINATION CONTROLS */}
                                            {tenants.length > 0 && (
                                                <div className={styles.paginationBar}>
                                                    <div className={styles.paginationInfo}>
                                                        Showing <strong>{Math.min((tenantsPage - 1) * tenantsPerPage + 1, tenants.length)}</strong> to <strong>{Math.min(tenantsPage * tenantsPerPage, tenants.length)}</strong> of <strong>{tenants.length}</strong> cafes
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#64748b' }}>
                                                            <span>Per page:</span>
                                                            <select
                                                                className={styles.pageSizeSelect}
                                                                value={tenantsPerPage}
                                                                onChange={(e) => {
                                                                    setTenantsPerPage(Number(e.target.value));
                                                                    setTenantsPage(1);
                                                                }}
                                                            >
                                                                <option value={5}>5</option>
                                                                <option value={8}>8</option>
                                                                <option value={10}>10</option>
                                                                <option value={20}>20</option>
                                                            </select>
                                                        </div>
                                                        <div className={styles.paginationControls}>
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={tenantsPage === 1}
                                                                onClick={() => setTenantsPage(p => Math.max(1, p - 1))}
                                                                title="Previous Page"
                                                            >
                                                                <ChevronLeft size={16} />
                                                            </button>
                                                            {Array.from({ length: totalTenantsPages }, (_, i) => i + 1).map(page => (
                                                                <button
                                                                    key={page}
                                                                    type="button"
                                                                    className={`${styles.pageBtn} ${tenantsPage === page ? styles.activePageBtn : ''}`}
                                                                    onClick={() => setTenantsPage(page)}
                                                                >
                                                                    {page}
                                                                </button>
                                                            ))}
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={tenantsPage === totalTenantsPages}
                                                                onClick={() => setTenantsPage(p => Math.min(totalTenantsPages, p + 1))}
                                                                title="Next Page"
                                                            >
                                                                <ChevronRight size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* SECTION: ONBOARDING & CAFE APPLICATIONS QUEUE */}
                        {activeTab === 'onboarding' && (
                            <motion.div
                                key="onboarding"
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {(() => {
                                    const filteredRequests = onboardingRequests.filter(r => {
                                        if (requestFilter === 'all') return true;
                                        return r.status === requestFilter;
                                    });
                                    const totalReqPages = Math.max(1, Math.ceil(filteredRequests.length / requestsPerPage));
                                    const paginatedRequests = filteredRequests.slice((requestsPage - 1) * requestsPerPage, requestsPage * requestsPerPage);

                                    const totalInvPages = Math.max(1, Math.ceil(sentInvitations.length / invitesPerPage));
                                    const paginatedInvites = sentInvitations.slice((invitesPage - 1) * invitesPerPage, invitesPage * invitesPerPage);

                                    const pendingCount = onboardingRequests.filter(r => r.status === 'pending_approval').length;

                                    return (
                                        <div className={styles.tableSection}>
                                            {/* SUB-TABS: Submitted Applications vs Sent Invitations */}
                                            <div className={styles.subTabContainer}>
                                                <button
                                                    type="button"
                                                    className={`${styles.subTabBtn} ${activeAppsSubTab === 'submitted' ? styles.subTabBtnActive : ''}`}
                                                    onClick={() => setActiveAppsSubTab('submitted')}
                                                >
                                                    <UserCheck size={15} />
                                                    <span>Submitted Applications</span>
                                                    <span className={`${styles.subTabBadge} ${activeAppsSubTab === 'submitted' ? (pendingCount > 0 ? styles.subTabBadgeAlert : styles.subTabBadgeActive) : ''}`}>
                                                        {onboardingRequests.length}
                                                    </span>
                                                    {pendingCount > 0 && (
                                                        <span style={{ background: '#059669', color: '#fff', fontSize: '9px', fontWeight: 700, padding: '1px 6px', borderRadius: '100px' }}>
                                                            {pendingCount} Pending Review
                                                        </span>
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    className={`${styles.subTabBtn} ${activeAppsSubTab === 'invitations' ? styles.subTabBtnActive : ''}`}
                                                    onClick={() => setActiveAppsSubTab('invitations')}
                                                >
                                                    <Send size={14} />
                                                    <span>Sent Invitations (Awaiting Submission)</span>
                                                    <span className={`${styles.subTabBadge} ${activeAppsSubTab === 'invitations' ? styles.subTabBadgeActive : ''}`}>
                                                        {sentInvitations.length}
                                                    </span>
                                                </button>
                                            </div>

                                            {activeAppsSubTab === 'submitted' ? (
                                                <>
                                                    {/* TABLE 1: SUBMITTED APPLICATIONS */}
                                                    <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <div>
                                                            <h2>Submitted Applications ({filteredRequests.length})</h2>

                                                        </div>

                                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                            <div className={styles.timeRangeTabs}>
                                                                {['all', 'pending_approval', 'approved', 'rejected'].map(st => (
                                                                    <button
                                                                        key={st}
                                                                        type="button"
                                                                        className={`${styles.timeRangeBtn} ${requestFilter === st ? styles.timeRangeBtnActive : ''}`}
                                                                        onClick={() => { setRequestFilter(st); setRequestsPage(1); }}
                                                                    >
                                                                        {st === 'all' ? 'All' : st === 'pending_approval' ? 'Pending Approval' : st.toUpperCase()}
                                                                    </button>
                                                                ))}
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className={styles.inviteTopBtn}
                                                                onClick={() => {
                                                                    setGeneratedInviteLink('');
                                                                    setShowInviteModal(true);
                                                                }}
                                                            >
                                                                <Send size={13} /> New Invite Link
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className={styles.tableWrapper}>
                                                        <table className={styles.table}>
                                                            <thead>
                                                                <tr>
                                                                    <th>ESTABLISHMENT & OWNER</th>
                                                                    <th>CONTACT INFO</th>
                                                                    <th>CITY / LOCATION</th>
                                                                    <th>SOURCE</th>
                                                                    <th>STATUS</th>
                                                                    <th>SUBMITTED</th>
                                                                    <th>ACTIONS</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {paginatedRequests.length === 0 ? (
                                                                    <tr>
                                                                        <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                                                                            <UserCheck size={32} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.4 }} />
                                                                            No submitted applications found matching filter.
                                                                        </td>
                                                                    </tr>
                                                                ) : (
                                                                    paginatedRequests.map(req => {
                                                                        const isPending = req.status === 'pending_approval';
                                                                        const isApproved = req.status === 'approved';
                                                                        const isRejected = req.status === 'rejected';

                                                                        return (
                                                                            <tr key={req._id}>
                                                                                <td>
                                                                                    <div className={styles.tenantName}>{req.businessName}</div>
                                                                                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                                                                                        {req.ownerName || 'Applicant'}
                                                                                    </div>
                                                                                </td>
                                                                                <td>
                                                                                    <div style={{ color: '#0f172a', fontWeight: 600, fontSize: '12px', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                                                        {req.email}
                                                                                        {req.isEmailVerified && (
                                                                                            <CheckCircle2 size={12} color="#059669" title="Email Verified" />
                                                                                        )}
                                                                                    </div>
                                                                                    <div style={{ color: '#64748b', fontSize: '11px' }}>
                                                                                        {req.phone ? `+91 ${req.phone}` : '—'}
                                                                                    </div>
                                                                                </td>
                                                                                <td>
                                                                                    <div style={{ fontSize: '12px', color: '#334155', fontWeight: 500 }}>
                                                                                        {req.city || req.address || '—'}
                                                                                    </div>
                                                                                </td>
                                                                                <td>
                                                                                    <span className={styles.badge} style={req.source === 'admin_invite' ? { background: '#eef2ff', color: '#4338ca' } : { background: '#f1f5f9', color: '#475569' }}>
                                                                                        {req.source === 'admin_invite' ? 'Admin Invite' : 'Public Sign-up'}
                                                                                    </span>
                                                                                </td>
                                                                                <td>
                                                                                    {isPending ? (
                                                                                        <span className={styles.badge} style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' }}>
                                                                                            Pending Review
                                                                                        </span>
                                                                                    ) : isApproved ? (
                                                                                        <span className={styles.badge} style={{ background: '#dcfce7', color: '#166534' }}>
                                                                                            Approved & Live
                                                                                        </span>
                                                                                    ) : (
                                                                                        <span className={styles.badge} style={{ background: '#fee2e2', color: '#dc2626' }}>
                                                                                            Rejected
                                                                                        </span>
                                                                                    )}
                                                                                </td>
                                                                                <td style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                    {req.submittedAt ? new Date(req.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : (req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—')}
                                                                                </td>
                                                                                <td>
                                                                                    <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center' }}>
                                                                                        {isPending && (
                                                                                            <>
                                                                                                <button
                                                                                                    type="button"
                                                                                                    className={styles.approveActionBtn}
                                                                                                    onClick={() => {
                                                                                                        setApprovingRequest(req);
                                                                                                        setApprovePlan(req.requestedPlan || 'free_trial');
                                                                                                        setShowApproveModal(true);
                                                                                                    }}
                                                                                                    title="Approve & Onboard Cafe"
                                                                                                >
                                                                                                    <CheckCircle2 size={13} />
                                                                                                </button>
                                                                                                <button
                                                                                                    type="button"
                                                                                                    className={styles.rejectActionBtn}
                                                                                                    onClick={() => handleRejectRequest(req)}
                                                                                                    title="Reject Application"
                                                                                                >
                                                                                                    <X size={13} />
                                                                                                </button>
                                                                                            </>
                                                                                        )}
                                                                                        {isApproved && (
                                                                                            <span style={{ fontSize: '11px', color: '#059669', fontWeight: 600 }}>Active</span>
                                                                                        )}
                                                                                        {isRejected && (
                                                                                            <span style={{ fontSize: '11px', color: '#991b1b', fontWeight: 500 }} title={req.rejectionReason}>Declined</span>
                                                                                        )}
                                                                                        <button
                                                                                            type="button"
                                                                                            className={styles.deleteBtn}
                                                                                            onClick={() => handleDeleteApplication(req)}
                                                                                            title="Delete Application and Associated Records"
                                                                                        >
                                                                                            <Trash2 size={13} />
                                                                                        </button>
                                                                                    </div>
                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                    })
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>

                                                    {/* Pagination for Submitted Applications */}
                                                    {filteredRequests.length > 0 && (
                                                        <div className={styles.paginationBar}>
                                                            <div className={styles.paginationInfo}>
                                                                Showing <strong>{Math.min((requestsPage - 1) * requestsPerPage + 1, filteredRequests.length)}</strong> to <strong>{Math.min(requestsPage * requestsPerPage, filteredRequests.length)}</strong> of <strong>{filteredRequests.length}</strong> applications
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#64748b' }}>
                                                                    <span>Per page:</span>
                                                                    <select
                                                                        className={styles.pageSizeSelect}
                                                                        value={requestsPerPage}
                                                                        onChange={(e) => {
                                                                            setRequestsPerPage(Number(e.target.value));
                                                                            setRequestsPage(1);
                                                                        }}
                                                                    >
                                                                        <option value={5}>5</option>
                                                                        <option value={8}>8</option>
                                                                        <option value={10}>10</option>
                                                                        <option value={20}>20</option>
                                                                    </select>
                                                                </div>
                                                                <div className={styles.paginationControls}>
                                                                    <button
                                                                        type="button"
                                                                        className={styles.pageBtn}
                                                                        disabled={requestsPage === 1}
                                                                        onClick={() => setRequestsPage(p => Math.max(1, p - 1))}
                                                                        title="Previous Page"
                                                                    >
                                                                        <ChevronLeft size={16} />
                                                                    </button>
                                                                    {Array.from({ length: totalReqPages }, (_, i) => i + 1).map(page => (
                                                                        <button
                                                                            key={page}
                                                                            type="button"
                                                                            className={`${styles.pageBtn} ${requestsPage === page ? styles.activePageBtn : ''}`}
                                                                            onClick={() => setRequestsPage(page)}
                                                                        >
                                                                            {page}
                                                                        </button>
                                                                    ))}
                                                                    <button
                                                                        type="button"
                                                                        className={styles.pageBtn}
                                                                        disabled={requestsPage === totalReqPages}
                                                                        onClick={() => setRequestsPage(p => Math.min(totalReqPages, p + 1))}
                                                                        title="Next Page"
                                                                    >
                                                                        <ChevronRight size={16} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    {/* TABLE 2: SENT INVITATIONS (Awaiting Cafe Submission) */}
                                                    <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <div>
                                                            <h2>Sent Invitations ({sentInvitations.length})</h2>

                                                        </div>

                                                        <button
                                                            type="button"
                                                            className={styles.inviteTopBtn}
                                                            onClick={() => {
                                                                setGeneratedInviteLink('');
                                                                setShowInviteModal(true);
                                                            }}
                                                        >
                                                            <Send size={13} /> Dispatch New Invite
                                                        </button>
                                                    </div>

                                                    <div className={styles.tableWrapper}>
                                                        <table className={styles.table}>
                                                            <thead>
                                                                <tr>
                                                                    <th>INVITED RECIPIENT</th>
                                                                    <th>CAFE / BUSINESS</th>
                                                                    <th>ASSIGNED PLAN</th>
                                                                    <th>DATE SENT</th>
                                                                    <th>INVITATION LINK</th>
                                                                    <th>STATUS</th>
                                                                    <th>ACTIONS</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {paginatedInvites.length === 0 ? (
                                                                    <tr>
                                                                        <td colSpan="7" style={{ textAlign: 'center', padding: '3rem 1rem', color: '#64748b' }}>
                                                                            <Send size={32} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.4 }} />
                                                                            No pending invitations found. Click "+ Dispatch New Invite" to invite a cafe owner.
                                                                        </td>
                                                                    </tr>
                                                                ) : (
                                                                    paginatedInvites.map(inv => {
                                                                        const planLabels = {
                                                                            'free_trial': '14-Day Free Trial',
                                                                            '1_month': '1 Month Starter',
                                                                            '6_months': '6 Months Saver',
                                                                            '1_year': '1 Year Ultimate'
                                                                        };
                                                                        const isResending = resendingInviteId === inv._id;

                                                                        return (
                                                                            <tr key={inv._id}>
                                                                                <td>
                                                                                    <div style={{ color: '#0f172a', fontWeight: 600, fontSize: '12px' }}>
                                                                                        {inv.email}
                                                                                    </div>
                                                                                    {inv.ownerName && (
                                                                                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                            {inv.ownerName}
                                                                                        </div>
                                                                                    )}
                                                                                </td>
                                                                                <td>
                                                                                    <div className={styles.tenantName}>
                                                                                        {inv.businessName || 'Cafe Partner'}
                                                                                    </div>
                                                                                    {inv.phone && inv.phone !== '0000000000' && (
                                                                                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                            +91 {inv.phone}
                                                                                        </div>
                                                                                    )}
                                                                                </td>
                                                                                <td>
                                                                                    <span className={styles.badge} style={{ background: '#f1f5f9', color: '#334155', fontWeight: 600 }}>
                                                                                        {planLabels[inv.requestedPlan] || inv.requestedPlan || 'Free Trial'}
                                                                                    </span>
                                                                                </td>
                                                                                <td style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                    {new Date(inv.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                                                </td>
                                                                                <td>
                                                                                    {inv.inviteToken ? (
                                                                                        <div className={styles.inviteUrlBox}>
                                                                                            <span>...{inv.inviteToken.slice(-10)}</span>
                                                                                            <button
                                                                                                type="button"
                                                                                                className={styles.copyMiniBtn}
                                                                                                onClick={() => handleCopyInviteLink(inv.inviteToken)}
                                                                                                title="Copy full invite URL to clipboard"
                                                                                            >
                                                                                                <Copy size={11} /> Copy
                                                                                            </button>
                                                                                        </div>
                                                                                    ) : (
                                                                                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>—</span>
                                                                                    )}
                                                                                </td>
                                                                                <td>
                                                                                    <span className={styles.badge} style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                                                                                        Awaiting Submission
                                                                                    </span>
                                                                                </td>
                                                                                <td>
                                                                                    <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                                                                        <button
                                                                                            type="button"
                                                                                            className={styles.resendActionBtn}
                                                                                            onClick={() => handleResendInvite(inv)}
                                                                                            disabled={isResending}
                                                                                            title="Resend invitation email to this recipient"
                                                                                        >
                                                                                            <RefreshCw size={11} className={isResending ? styles.spin : ''} />
                                                                                            {isResending ? 'Sending...' : 'Resend'}
                                                                                        </button>
                                                                                        <button
                                                                                            type="button"
                                                                                            className={styles.revokeActionBtn}
                                                                                            onClick={() => handleRevokeInvite(inv)}
                                                                                            title="Revoke / Delete this invite link"
                                                                                        >
                                                                                            <Trash2 size={11} />
                                                                                        </button>
                                                                                    </div>
                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                    })
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>

                                                    {/* Pagination for Sent Invitations */}
                                                    {sentInvitations.length > 0 && (
                                                        <div className={styles.paginationBar}>
                                                            <div className={styles.paginationInfo}>
                                                                Showing <strong>{Math.min((invitesPage - 1) * invitesPerPage + 1, sentInvitations.length)}</strong> to <strong>{Math.min(invitesPage * invitesPerPage, sentInvitations.length)}</strong> of <strong>{sentInvitations.length}</strong> invitations
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#64748b' }}>
                                                                    <span>Per page:</span>
                                                                    <select
                                                                        className={styles.pageSizeSelect}
                                                                        value={invitesPerPage}
                                                                        onChange={(e) => {
                                                                            setInvitesPerPage(Number(e.target.value));
                                                                            setInvitesPage(1);
                                                                        }}
                                                                    >
                                                                        <option value={5}>5</option>
                                                                        <option value={8}>8</option>
                                                                        <option value={10}>10</option>
                                                                        <option value={20}>20</option>
                                                                    </select>
                                                                </div>
                                                                <div className={styles.paginationControls}>
                                                                    <button
                                                                        type="button"
                                                                        className={styles.pageBtn}
                                                                        disabled={invitesPage === 1}
                                                                        onClick={() => setInvitesPage(p => Math.max(1, p - 1))}
                                                                        title="Previous Page"
                                                                    >
                                                                        <ChevronLeft size={16} />
                                                                    </button>
                                                                    {Array.from({ length: totalInvPages }, (_, i) => i + 1).map(page => (
                                                                        <button
                                                                            key={page}
                                                                            type="button"
                                                                            className={`${styles.pageBtn} ${invitesPage === page ? styles.activePageBtn : ''}`}
                                                                            onClick={() => setInvitesPage(page)}
                                                                        >
                                                                            {page}
                                                                        </button>
                                                                    ))}
                                                                    <button
                                                                        type="button"
                                                                        className={styles.pageBtn}
                                                                        disabled={invitesPage === totalInvPages}
                                                                        onClick={() => setInvitesPage(p => Math.min(totalInvPages, p + 1))}
                                                                        title="Next Page"
                                                                    >
                                                                        <ChevronRight size={16} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* SECTION 2: DEMO INQUIRIES */}
                        {activeTab === 'inquiries' && (
                            <motion.div
                                key="inquiries"
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {(() => {
                                    const totalLeadsPages = Math.max(1, Math.ceil(leads.length / leadsPerPage));
                                    const paginatedLeads = leads.slice((leadsPage - 1) * leadsPerPage, leadsPage * leadsPerPage);

                                    return (
                                        <div className={styles.tableSection}>
                                            <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div>
                                                    <h2>Website Demo Inquiries ({leads.length})</h2>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => { setLoading(true); fetchTenantsAndLeads(); }}
                                                    className={styles.inlineRefreshBtn}
                                                    title="Refresh demo inquiries"
                                                >
                                                    <RefreshCw size={13} className={loading ? styles.spin : ''} />
                                                </button>
                                            </div>

                                            <div className={styles.tableWrapper}>
                                                <table className={styles.table}>
                                                    <thead>
                                                        <tr>
                                                            <th>Contact Name</th>
                                                            <th>Email</th>
                                                            <th>Phone Number</th>
                                                            <th>Date Received</th>
                                                            <th>Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loading ? (
                                                            <TableRowSkeleton rows={5} cols={5} />
                                                        ) : paginatedLeads.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                                                                    No demo inquiries logged yet.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            paginatedLeads.map((lead, idx) => (
                                                                <motion.tr
                                                                    key={lead._id}
                                                                    initial={{ opacity: 0, y: 8 }}
                                                                    animate={{ opacity: 1, y: 0 }}
                                                                    transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.3) }}
                                                                >
                                                                    <td style={{ fontWeight: 500, color: '#0f172a' }}>
                                                                        {lead.fullName || lead.contactName || 'Lead'}
                                                                    </td>
                                                                    <td>{lead.workEmail || lead.email}</td>
                                                                    <td>
                                                                        <a href={`tel:${lead.phone}`} style={{ color: '#4f46e5', fontWeight: 550, textDecoration: 'none' }}>
                                                                            {lead.phone}
                                                                        </a>
                                                                    </td>
                                                                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                                                                        {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-IN') : 'Recent'}
                                                                    </td>
                                                                    <td>
                                                                        <button
                                                                            type="button"
                                                                            className={styles.deleteBtn}
                                                                            onClick={() => handleDeleteLead(lead._id)}
                                                                            title="Delete Lead"
                                                                        >
                                                                            <Trash2 size={13} />
                                                                        </button>
                                                                    </td>
                                                                </motion.tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* PAGINATION CONTROLS FOR INQUIRIES */}
                                            {leads.length > 0 && (
                                                <div className={styles.paginationBar}>
                                                    <div className={styles.paginationInfo}>
                                                        Showing <strong>{Math.min((leadsPage - 1) * leadsPerPage + 1, leads.length)}</strong> to <strong>{Math.min(leadsPage * leadsPerPage, leads.length)}</strong> of <strong>{leads.length}</strong> leads
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                        <div className={styles.paginationControls}>
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={leadsPage === 1}
                                                                onClick={() => setLeadsPage(p => Math.max(1, p - 1))}
                                                                title="Previous Page"
                                                            >
                                                                <ChevronLeft size={16} />
                                                            </button>
                                                            {Array.from({ length: totalLeadsPages }, (_, i) => i + 1).map(page => (
                                                                <button
                                                                    key={page}
                                                                    type="button"
                                                                    className={`${styles.pageBtn} ${leadsPage === page ? styles.activePageBtn : ''}`}
                                                                    onClick={() => setLeadsPage(page)}
                                                                >
                                                                    {page}
                                                                </button>
                                                            ))}
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={leadsPage === totalLeadsPages}
                                                                onClick={() => setLeadsPage(p => Math.min(totalLeadsPages, p + 1))}
                                                                title="Next Page"
                                                            >
                                                                <ChevronRight size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* SECTION 3: SUPPORT & AI ISSUE TICKETS */}
                        {activeTab === 'tickets' && (
                            <motion.div
                                key="tickets"
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {(() => {
                                    const filteredTickets = tickets.filter(t => {
                                        if (ticketFilter === 'all') return true;
                                        return t.status === ticketFilter;
                                    });
                                    const totalTicketsPages = Math.max(1, Math.ceil(filteredTickets.length / ticketsPerPage));
                                    const paginatedTickets = filteredTickets.slice((ticketsPage - 1) * ticketsPerPage, ticketsPage * ticketsPerPage);

                                    return (
                                        <div className={styles.tableSection}>
                                            <div className={styles.tableHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                                                <div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <h2>Support & Issue Tickets ({tickets.length})</h2>
                                                        {stats.openTicketsCount > 0 && (
                                                            <span style={{ background: '#fee2e2', color: '#dc2626', fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '100px', border: '1px solid #fecaca' }}>
                                                                {stats.openTicketsCount} Active
                                                            </span>
                                                        )}
                                                    </div>

                                                </div>

                                                {/* Filter Pills */}
                                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                                                    {[
                                                        { id: 'all', label: 'All' },
                                                        { id: 'open', label: 'Open' },
                                                        { id: 'in_progress', label: 'In Progress' },
                                                        { id: 'resolved', label: 'Resolved' },
                                                        { id: 'closed', label: 'Closed' }
                                                    ].map(f => (
                                                        <button
                                                            key={f.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setTicketFilter(f.id);
                                                                setTicketsPage(1);
                                                            }}
                                                            style={{
                                                                padding: '6px 12px',
                                                                borderRadius: '8px',
                                                                border: ticketFilter === f.id ? '1.5px solid #4f46e5' : '1px solid #cbd5e1',
                                                                background: ticketFilter === f.id ? '#eef2ff' : '#ffffff',
                                                                color: ticketFilter === f.id ? '#4338ca' : '#475569',
                                                                fontSize: '12px',
                                                                fontWeight: 500,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            {f.label}
                                                        </button>
                                                    ))}

                                                    <button
                                                        type="button"
                                                        onClick={() => { setLoading(true); fetchTenantsAndLeads(); }}
                                                        className={styles.inlineRefreshBtn}
                                                        title="Refresh issue tickets"
                                                    >
                                                        <RefreshCw size={13} className={loading ? styles.spin : ''} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className={styles.tableWrapper}>
                                                <table className={styles.table}>
                                                    <thead>
                                                        <tr>
                                                            <th>Ticket #</th>
                                                            <th>Cafe Outlet</th>
                                                            <th>Category</th>
                                                            <th>Subject & Details</th>
                                                            <th>Priority</th>
                                                            <th>Status</th>
                                                            <th>Submitted</th>
                                                            <th>Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loading ? (
                                                            <TableRowSkeleton rows={5} cols={8} />
                                                        ) : paginatedTickets.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                                                                    <CheckCircle2 size={32} color="#86efac" style={{ margin: '0 auto 8px auto', display: 'block' }} />
                                                                    No tickets match the selected filter.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            paginatedTickets.map((ticket, idx) => (
                                                                <motion.tr
                                                                    key={ticket._id}
                                                                    initial={{ opacity: 0, y: 8 }}
                                                                    animate={{ opacity: 1, y: 0 }}
                                                                    transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.3) }}
                                                                >
                                                                    <td style={{ fontWeight: 550, color: '#4f46e5' }}>
                                                                        #{ticket.ticketNumber}
                                                                    </td>
                                                                    <td>
                                                                        <div style={{ fontWeight: 550, color: '#0f172a' }}>{ticket.tenantName || 'Cafe Outlet'}</div>
                                                                        {ticket.contactPhone && (
                                                                            <div style={{ fontSize: '11px', color: '#64748b' }}>{ticket.contactPhone}</div>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569', background: '#f1f5f9', padding: '2px 8px', borderRadius: '6px' }}>
                                                                            {ticket.category}
                                                                        </span>
                                                                    </td>
                                                                    <td style={{ maxWidth: 260 }}>
                                                                        <div style={{ fontWeight: 500, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                            {ticket.subject}
                                                                        </div>
                                                                        <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                            {ticket.description}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <span style={{
                                                                            fontSize: '11px',
                                                                            fontWeight: 550,
                                                                            padding: '2px 8px',
                                                                            borderRadius: '100px',
                                                                            background: ticket.priority === 'urgent' ? '#fee2e2' : ticket.priority === 'high' ? '#fef3c7' : '#f0fdf4',
                                                                            color: ticket.priority === 'urgent' ? '#dc2626' : ticket.priority === 'high' ? '#d97706' : '#16a34a'
                                                                        }}>
                                                                            {ticket.priority.toUpperCase()}
                                                                        </span>
                                                                    </td>
                                                                    <td>
                                                                        <span className={styles.badge} style={{
                                                                            background: ticket.status === 'open' ? '#fee2e2' : ticket.status === 'in_progress' ? '#fef3c7' : ticket.status === 'resolved' ? '#dcfce7' : '#f1f5f9',
                                                                            color: ticket.status === 'open' ? '#dc2626' : ticket.status === 'in_progress' ? '#d97706' : ticket.status === 'resolved' ? '#16a34a' : '#64748b'
                                                                        }}>
                                                                            {(ticket.status || 'open').replace('_', ' ').toUpperCase()}
                                                                        </span>
                                                                    </td>
                                                                    <td style={{ fontSize: '12px', color: '#64748b' }}>
                                                                        {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Recent'}
                                                                    </td>
                                                                    <td>
                                                                        <button
                                                                            type="button"
                                                                            className={styles.reviewBtn}
                                                                            onClick={() => {
                                                                                setSelectedTicket(ticket);
                                                                                setTicketAdminNotes(ticket.adminNotes || '');
                                                                            }}
                                                                            title="Review & Resolve Ticket"
                                                                        >
                                                                            <Eye size={13} />
                                                                        </button>
                                                                    </td>
                                                                </motion.tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* PAGINATION CONTROLS FOR TICKETS */}
                                            {filteredTickets.length > 0 && (
                                                <div className={styles.paginationBar}>
                                                    <div className={styles.paginationInfo}>
                                                        Showing <strong>{Math.min((ticketsPage - 1) * ticketsPerPage + 1, filteredTickets.length)}</strong> to <strong>{Math.min(ticketsPage * ticketsPerPage, filteredTickets.length)}</strong> of <strong>{filteredTickets.length}</strong> tickets
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                        <div className={styles.paginationControls}>
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={ticketsPage === 1}
                                                                onClick={() => setTicketsPage(p => Math.max(1, p - 1))}
                                                                title="Previous Page"
                                                            >
                                                                <ChevronLeft size={16} />
                                                            </button>
                                                            {Array.from({ length: totalTicketsPages }, (_, i) => i + 1).map(page => (
                                                                <button
                                                                    key={page}
                                                                    type="button"
                                                                    className={`${styles.pageBtn} ${ticketsPage === page ? styles.activePageBtn : ''}`}
                                                                    onClick={() => setTicketsPage(page)}
                                                                >
                                                                    {page}
                                                                </button>
                                                            ))}
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={ticketsPage === totalTicketsPages}
                                                                onClick={() => setTicketsPage(p => Math.min(totalTicketsPages, p + 1))}
                                                                title="Next Page"
                                                            >
                                                                <ChevronRight size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                            </motion.div>
                        )}

                        {/* SECTION 4: TRAFFIC & USER ACTIVITIES INTELLIGENCE HUB */}
                        {activeTab === 'analytics' && (
                            <motion.div
                                key="analytics"
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {(() => {
                                    const summary = analyticsStats?.summary || {
                                        todayViews: 0,
                                        yesterdayViews: 0,
                                        todayUnique: 0,
                                        todayGrowth: 0,
                                        totalLogs: 0,
                                        todayLeads: 0,
                                        todayOrders: 0
                                    };

                                    const dailyStats = analyticsStats?.dailyStats || [];
                                    const maxDailyView = Math.max(1, ...dailyStats.map(d => Math.max(d.pageviews || 0, d.uniqueVisitors || 0)));
                                    const topPages = analyticsStats?.topPages || [];
                                    const devices = analyticsStats?.devices || { Mobile: 0, Desktop: 0, Tablet: 0 };
                                    const totalDevices = Math.max(1, (devices.Mobile || 0) + (devices.Desktop || 0) + (devices.Tablet || 0));
                                    const cities = analyticsStats?.cities || [];

                                    return (
                                        <div>
                                            {/* ANALYTICS HEADER */}
                                            <div className={styles.analyticsHeader}>
                                                <div className={styles.analyticsHeaderTitle}>
                                                    <h2>
                                                        <Activity size={18} color="#4f46e5" />
                                                        Website Traffic & User Activity Intelligence
                                                    </h2>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                    <div className={styles.liveBadge}>
                                                        <span className={styles.pulseDot}></span>
                                                        Live Telemetry
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={styles.refreshBtn}
                                                        onClick={() => {
                                                            fetchAnalyticsStats();
                                                            fetchActivities(activitiesPage, activityCategory, activitySearch);
                                                        }}
                                                        title="Refresh Analytics & Activity Feed"
                                                    >
                                                        <RefreshCw size={13} className={loadingAnalytics ? styles.spin : ''} />
                                                        <span>Refresh Data</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* 4 KPI METRIC CARDS */}
                                            <div className={styles.analyticsKpiGrid}>
                                                <div className={styles.kpiCard}>
                                                    <div className={styles.kpiHeader}>
                                                        <h3>Today's Unique Visitors</h3>
                                                        <div className={styles.kpiIconBox} style={{ background: '#eef2ff', color: '#4f46e5' }}>
                                                            <Users size={16} />
                                                        </div>
                                                    </div>
                                                    <p className={styles.kpiValue}>{summary.todayUnique.toLocaleString('en-IN')}</p>
                                                    <p className={styles.kpiSubtext}>
                                                        <span className={`${styles.kpiTrendBadge} ${summary.todayGrowth >= 0 ? styles.trendUp : styles.trendDown}`}>
                                                            {summary.todayGrowth >= 0 ? '↑' : '↓'} {Math.abs(summary.todayGrowth)}%
                                                        </span>
                                                        vs yesterday ({summary.yesterdayViews || 0} hits)
                                                    </p>
                                                </div>

                                                <div className={styles.kpiCard}>
                                                    <div className={styles.kpiHeader}>
                                                        <h3>Today's Pageviews</h3>
                                                        <div className={styles.kpiIconBox} style={{ background: '#e0f2fe', color: '#0284c7' }}>
                                                            <Eye size={16} />
                                                        </div>
                                                    </div>
                                                    <p className={styles.kpiValue}>{summary.todayViews.toLocaleString('en-IN')}</p>
                                                    <p className={styles.kpiSubtext}>
                                                        Total across homepage, demo & menus
                                                    </p>
                                                </div>

                                                <div className={styles.kpiCard}>
                                                    <div className={styles.kpiHeader}>
                                                        <h3>Platform Actions Logged</h3>
                                                        <div className={styles.kpiIconBox} style={{ background: '#ecfdf5', color: '#059669' }}>
                                                            <Activity size={16} />
                                                        </div>
                                                    </div>
                                                    <p className={styles.kpiValue}>{summary.totalLogs.toLocaleString('en-IN')}</p>
                                                    <p className={styles.kpiSubtext}>
                                                        Real-time user actions, clicks & orders
                                                    </p>
                                                </div>

                                                <div className={styles.kpiCard}>
                                                    <div className={styles.kpiHeader}>
                                                        <h3>Conversions Today</h3>
                                                        <div className={styles.kpiIconBox} style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                                                            <TrendingUp size={16} />
                                                        </div>
                                                    </div>
                                                    <p className={styles.kpiValue}>{(summary.todayLeads + summary.todayOrders).toLocaleString('en-IN')}</p>
                                                    <p className={styles.kpiSubtext}>
                                                        <strong>{summary.todayLeads}</strong> Demo Leads · <strong>{summary.todayOrders}</strong> Orders
                                                    </p>
                                                </div>
                                            </div>

                                            {/* DAILY TRAFFIC TREND CHART */}
                                            <div className={styles.analyticsCard}>
                                                <div className={styles.analyticsCardHeader}>
                                                    <div className={styles.analyticsCardHeaderTitle}>
                                                        <h3>
                                                            <BarChart3 size={15} color="#4f46e5" />
                                                            Daily Website Traffic & Visitor Volume (Last 7 Days)
                                                        </h3>
                                                    </div>
                                                    <div className={styles.chartLegend}>
                                                        <div className={styles.legendPill}>
                                                            <span className={styles.legendDotViews}></span>
                                                            <span>Pageviews</span>
                                                        </div>
                                                        <div className={styles.legendPill}>
                                                            <span className={styles.legendDotVisitors}></span>
                                                            <span>Unique Visitors</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className={styles.chartCanvasWrapper}>
                                                    <div className={styles.barChartRow}>
                                                        {dailyStats.map((day, idx) => {
                                                            const viewsPct = Math.min(100, Math.max(10, Math.round((day.pageviews / maxDailyView) * 100)));
                                                            const visitorsPct = Math.min(100, Math.max(8, Math.round((day.uniqueVisitors / maxDailyView) * 100)));
                                                            const isHovered = hoveredBarIndex === idx;

                                                            return (
                                                                <div
                                                                    key={idx}
                                                                    className={styles.dayColumn}
                                                                    onMouseEnter={() => setHoveredBarIndex(idx)}
                                                                    onMouseLeave={() => setHoveredBarIndex(null)}
                                                                >
                                                                    {isHovered && (
                                                                        <div className={styles.chartTooltip}>
                                                                            <span style={{ color: '#a5b4fc', fontSize: '11px' }}>{day.date}</span>
                                                                            <span>👁️ Pageviews: {day.pageviews}</span>
                                                                            <span>👤 Unique Visitors: {day.uniqueVisitors}</span>
                                                                        </div>
                                                                    )}
                                                                    <div className={styles.barsGroup}>
                                                                        <div
                                                                            className={`${styles.barFill} ${styles.barViews}`}
                                                                            style={{ height: `${viewsPct}%` }}
                                                                            title={`Pageviews: ${day.pageviews}`}
                                                                        />
                                                                        <div
                                                                            className={`${styles.barFill} ${styles.barVisitors}`}
                                                                            style={{ height: `${visitorsPct}%` }}
                                                                            title={`Unique Visitors: ${day.uniqueVisitors}`}
                                                                        />
                                                                    </div>
                                                                    <div className={styles.columnDateLabel}>{day.date.split(',')[0]}</div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* TWO COLUMN GRID: TOP PAGES & DEVICES / GEO */}
                                            <div className={styles.twoColGrid}>
                                                {/* TOP PAGES */}
                                                <div className={styles.analyticsCard} style={{ margin: 0 }}>
                                                    <div className={styles.analyticsCardHeader}>
                                                        <div className={styles.analyticsCardHeaderTitle}>
                                                            <h3>
                                                                <Globe size={18} color="#4f46e5" />
                                                                Top Visited Pages & Content Funnel
                                                            </h3>
                                                            <p>Most popular URLs and conversion checkpoints</p>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        {topPages.length === 0 ? (
                                                            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No pageview data recorded yet.</div>
                                                        ) : (
                                                            topPages.map((page, idx) => (
                                                                <div key={idx} className={styles.pageVisitItem}>
                                                                    <div className={styles.pageVisitMeta}>
                                                                        <div>
                                                                            <span className={styles.pagePath}>{page.path}</span>
                                                                            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                                                                                {getPageFriendlyTitle(page.path)}
                                                                            </div>
                                                                        </div>
                                                                        <div style={{ textAlign: 'right' }}>
                                                                            <span className={styles.pageViewsCount}>{page.count} visits</span>
                                                                            <div style={{ fontSize: '11px', fontWeight: 550, color: '#4f46e5' }}>
                                                                                {page.percentage}%
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className={styles.progressBarTrack}>
                                                                        <div className={styles.progressBarFill} style={{ width: `${page.percentage}%` }} />
                                                                    </div>
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </div>

                                                {/* DEVICES & LOCATIONS */}
                                                <div className={styles.analyticsCard} style={{ margin: 0 }}>
                                                    <div className={styles.analyticsCardHeader}>
                                                        <div className={styles.analyticsCardHeaderTitle}>
                                                            <h3>
                                                                <Smartphone size={18} color="#0891b2" />
                                                                Device & Audience Distribution
                                                            </h3>
                                                            <p>Breakdown across devices and active visitor metros</p>
                                                        </div>
                                                    </div>
                                                    <div className={styles.devicesList}>
                                                        <div className={styles.deviceRow}>
                                                            <div className={styles.deviceInfo}>
                                                                <div className={styles.deviceIcon}>
                                                                    <Smartphone size={18} />
                                                                </div>
                                                                <div>
                                                                    <div>Mobile Devices</div>
                                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>Smartphones & handheld QR scans</div>
                                                                </div>
                                                            </div>
                                                            <div style={{ textAlign: 'right' }}>
                                                                <div className={styles.deviceStats}>{devices.Mobile || 0} visits</div>
                                                                <div style={{ fontSize: '11px', fontWeight: 550, color: '#059669' }}>
                                                                    {Math.round(((devices.Mobile || 0) / totalDevices) * 100)}%
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className={styles.deviceRow}>
                                                            <div className={styles.deviceInfo}>
                                                                <div className={styles.deviceIcon}>
                                                                    <Laptop size={18} />
                                                                </div>
                                                                <div>
                                                                    <div>Desktop & Laptops</div>
                                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>SaaS portal & POS terminals</div>
                                                                </div>
                                                            </div>
                                                            <div style={{ textAlign: 'right' }}>
                                                                <div className={styles.deviceStats}>{devices.Desktop || 0} visits</div>
                                                                <div style={{ fontSize: '11px', fontWeight: 550, color: '#4f46e5' }}>
                                                                    {Math.round(((devices.Desktop || 0) / totalDevices) * 100)}%
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* TOP CITIES PILLS */}
                                                        <div style={{ marginTop: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                                                            <div style={{ fontSize: '0.75rem', fontWeight: 550, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '8px' }}>
                                                                Top Visitor Hubs
                                                            </div>
                                                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                                {cities.map((city, cIdx) => (
                                                                    <div key={cIdx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: 500, color: '#334155', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                                        <MapPin size={12} color="#6366f1" />
                                                                        {city.name} ({city.count})
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* GRANULAR USER ACTIVITY AUDIT LOG TABLE */}
                                            <div className={styles.tableSection}>
                                                <div className={styles.tableHeader}>
                                                    <div>
                                                        <h2>User Activity & Event Audit Trail ({activitiesTotal})</h2>
                                                        <p>Granular chronological log of actions performed by visitors, registered cafes, and admins</p>
                                                    </div>
                                                </div>

                                                {/* SEARCH & CATEGORY FILTERS */}
                                                <div className={styles.searchFilterBar}>
                                                    <div className={styles.searchInputWrapper}>
                                                        <Search size={15} className={styles.searchIcon} />
                                                        <input
                                                            type="text"
                                                            className={styles.searchInput}
                                                            placeholder="Search by user, email, cafe, IP, city, or action..."
                                                            value={activitySearch}
                                                            onChange={(e) => {
                                                                setActivitySearch(e.target.value);
                                                                fetchActivities(1, activityCategory, e.target.value);
                                                            }}
                                                        />
                                                    </div>

                                                    <div className={styles.categoryPills}>
                                                        {[
                                                            { id: 'all', label: 'All Activities' },
                                                            { id: 'Traffic', label: 'Traffic & Views' },
                                                            { id: 'Orders', label: 'Customer Orders' },
                                                            { id: 'Lead', label: 'Demo Leads' },
                                                            { id: 'Auth', label: 'Admin & Auth' },
                                                            { id: 'Operations', label: 'Operations' }
                                                        ].map(cat => (
                                                            <button
                                                                key={cat.id}
                                                                type="button"
                                                                className={`${styles.categoryPill} ${activityCategory === cat.id ? styles.activeCategoryPill : ''}`}
                                                                onClick={() => {
                                                                    setActivityCategory(cat.id);
                                                                    fetchActivities(1, cat.id, activitySearch);
                                                                }}
                                                            >
                                                                {cat.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* ACTIVITY STREAM TABLE */}
                                                <div className={styles.tableWrapper}>
                                                    <table className={styles.table}>
                                                        <thead>
                                                            <tr>
                                                                <th>Timestamp</th>
                                                                <th>User / Identity</th>
                                                                <th>Category</th>
                                                                <th>Action Performed</th>
                                                                <th>Page / Context</th>
                                                                <th>Device & Location</th>
                                                                <th>IP Address</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {loadingAnalytics ? (
                                                                <tr>
                                                                    <td colSpan={7} style={{ textAlign: 'center', padding: '0' }}>
                                                                        <div className={styles.tableLoaderContainer}>
                                                                            <div className={styles.tableSpinnerRing}></div>
                                                                            <span className={styles.tableLoaderText}>Loading activity telemetry audit log...</span>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ) : activities.length === 0 ? (
                                                                <tr>
                                                                    <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                                                                        No activity matches the current search or filter.
                                                                    </td>
                                                                </tr>
                                                            ) : (
                                                                activities.map(act => {
                                                                    const userObj = act.user || {};
                                                                    const isGuest = !userObj.role || userObj.role === 'guest';
                                                                    const isOrder = act.category === 'Orders';
                                                                    const isLead = act.category === 'Lead';
                                                                    const isAuth = act.category === 'Auth';

                                                                    let badgeClass = styles.badgeTraffic;
                                                                    if (isOrder) badgeClass = styles.badgeOrder;
                                                                    else if (isLead) badgeClass = styles.badgeLead;
                                                                    else if (isAuth) badgeClass = styles.badgeAuth;
                                                                    else if (act.category === 'Operations') badgeClass = styles.badgeOperations;

                                                                    return (
                                                                        <tr key={act._id}>
                                                                            <td style={{ fontSize: '12px', fontWeight: 500, color: '#64748b', whiteSpace: 'nowrap' }}>
                                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                                                                    <Clock size={12} color="#94a3b8" />
                                                                                    {formatActivityTime(act.timestamp)}
                                                                                </div>
                                                                            </td>
                                                                            <td>
                                                                                <div>
                                                                                    <div style={{ fontWeight: 550, color: '#0f172a', fontSize: '13px' }}>
                                                                                        {userObj.name || (isGuest ? 'Guest Visitor' : 'User')}
                                                                                        {userObj.role && (
                                                                                            <span className={`${styles.userRoleBadge} ${userObj.role === 'super_admin' ? styles.roleSuperAdmin : userObj.role === 'admin' ? styles.roleOwner : styles.roleVisitor}`}>
                                                                                                {userObj.role.replace('_', ' ')}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                        {userObj.tenantName && userObj.tenantName !== 'Public Web' ? (
                                                                                            <span>🏪 {userObj.tenantName}</span>
                                                                                        ) : (
                                                                                            <span>{userObj.email}</span>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            </td>
                                                                            <td>
                                                                                <span className={`${styles.eventBadge} ${badgeClass}`}>
                                                                                    {act.category || 'General'}
                                                                                </span>
                                                                            </td>
                                                                            <td>
                                                                                <div style={{ fontWeight: 500, color: '#1e293b', fontSize: '13px' }}>
                                                                                    {act.action}
                                                                                </div>
                                                                            </td>
                                                                            <td>
                                                                                <span style={{ fontFamily: 'monospace', fontSize: '12px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#475569' }}>
                                                                                    {act.path || '/'}
                                                                                </span>
                                                                            </td>
                                                                            <td>
                                                                                <div style={{ fontSize: '12px', color: '#334155' }}>
                                                                                    <div style={{ fontWeight: 600 }}>{act.city || 'Bangalore'}, {act.country || 'India'}</div>
                                                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                                        {act.device || 'Desktop'} · {act.browser || 'Chrome'}
                                                                                    </div>
                                                                                </div>
                                                                            </td>
                                                                            <td style={{ fontSize: '11px', fontFamily: 'monospace', color: '#64748b' }}>
                                                                                {act.ip || '127.0.0.1'}
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>

                                                {/* ACTIVITIES PAGINATION */}
                                                {activitiesTotal > 0 && (
                                                    <div className={styles.paginationBar}>
                                                        <div className={styles.paginationInfo}>
                                                            Showing <strong>{(activitiesPage - 1) * 12 + 1}</strong> to <strong>{Math.min(activitiesPage * 12, activitiesTotal)}</strong> of <strong>{activitiesTotal}</strong> events
                                                        </div>
                                                        <div className={styles.paginationControls}>
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={activitiesPage === 1}
                                                                onClick={() => fetchActivities(Math.max(1, activitiesPage - 1), activityCategory, activitySearch)}
                                                                title="Previous Page"
                                                            >
                                                                <ChevronLeft size={16} />
                                                            </button>
                                                            <span style={{ fontSize: '12px', fontWeight: 550, color: '#475569', padding: '0 8px' }}>
                                                                Page {activitiesPage} of {activitiesPages}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className={styles.pageBtn}
                                                                disabled={activitiesPage === activitiesPages}
                                                                onClick={() => fetchActivities(Math.min(activitiesPages, activitiesPage + 1), activityCategory, activitySearch)}
                                                                title="Next Page"
                                                            >
                                                                <ChevronRight size={16} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </motion.div>
                        )}
                    </AnimatePresence>

                </div>
            </main>

            {/* 0. INVITE CAFE OWNER MODAL */}
            {showInviteModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 520 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <Send size={18} color="#4338ca" /> Cafe Onboarding Link
                                </h2>

                            </div>
                            <button
                                type="button"
                                onClick={() => setShowInviteModal(false)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {generatedInviteLink ? (
                            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 18, textAlign: 'center' }}>
                                <CheckCircle2 size={36} color="#059669" style={{ margin: '0 auto 8px' }} />
                                <h3 style={{ margin: '0 0 6px', color: '#065f46', fontSize: '15px' }}>Invitation Dispatched!</h3>
                                <p style={{ margin: '0 0 14px', fontSize: '12px', color: '#1e293b' }}>
                                    An official email has been sent to <strong>{inviteForm.email}</strong> with their custom onboarding link.
                                </p>

                                <div style={{ display: 'flex', gap: 6, background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px 10px', alignItems: 'center' }}>
                                    <input
                                        type="text"
                                        readOnly
                                        value={generatedInviteLink}
                                        style={{ border: 'none', width: '100%', fontSize: '12px', outline: 'none', color: '#334155' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard.writeText(generatedInviteLink);
                                            toast.success('Link copied to clipboard!');
                                        }}
                                        style={{ background: '#059669', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                                    >
                                        <Copy size={12} /> Copy
                                    </button>
                                </div>

                                <div style={{ marginTop: 14 }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowInviteModal(false);
                                            setGeneratedInviteLink('');
                                        }}
                                        style={{
                                            width: '100%',
                                            background: '#059669',
                                            color: '#ffffff',
                                            border: 'none',
                                            borderRadius: 8,
                                            padding: '10px 18px',
                                            fontSize: '13px',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 6,
                                            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)',
                                            transition: 'background 0.2s ease, transform 0.15s ease'
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.background = '#047857'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.background = '#059669'; }}
                                    >
                                        <CheckCircle2 size={16} />
                                        <span>Done</span>
                                    </button>
                                </div>


                            </div>
                        ) : (
                            <form onSubmit={handleGenerateInvite} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <div className={styles.formGroup}>
                                    <label className={styles.inputLabel}>Cafe Owner / Business Email *</label>
                                    <input
                                        type="email"
                                        required
                                        className={styles.inputField}
                                        placeholder="name@restaurant.com"
                                        value={inviteForm.email}
                                        onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.inputLabel}>Cafe / Restaurant Name</label>
                                        <input
                                            type="text"
                                            className={styles.inputField}
                                            placeholder="e.g. Blue Tokai Bistro"
                                            value={inviteForm.businessName}
                                            onChange={(e) => setInviteForm(prev => ({ ...prev, businessName: e.target.value }))}
                                        />
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label className={styles.inputLabel}>Owner / Manager Name</label>
                                        <input
                                            type="text"
                                            className={styles.inputField}
                                            placeholder="e.g. Ramesh Verma"
                                            value={inviteForm.ownerName}
                                            onChange={(e) => setInviteForm(prev => ({ ...prev, ownerName: e.target.value }))}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.inputLabel}>Mobile Number (Optional)</label>
                                        <input
                                            type="tel"
                                            className={styles.inputField}
                                            placeholder="10-digit mobile"
                                            value={inviteForm.phone}
                                            maxLength={10}
                                            onChange={(e) => setInviteForm(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '') }))}
                                        />
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label className={styles.inputLabel}>Assigned Plan</label>
                                        <select
                                            className={styles.select}
                                            value={inviteForm.plan}
                                            onChange={(e) => setInviteForm(prev => ({ ...prev, plan: e.target.value }))}
                                        >
                                            <option value="free_trial">14-Day Free Trial (₹0)</option>
                                            <option value="1_month">1 Month Starter (₹999)</option>
                                            <option value="6_months">6 Months Saver (₹4,999)</option>
                                            <option value="1_year">1 Year Pro (₹10,999)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className={styles.modalActions}>
                                    <button
                                        type="button"
                                        onClick={() => setShowInviteModal(false)}
                                        className={styles.cancelBtn}
                                        disabled={isGeneratingInvite}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className={styles.saveBtn}
                                        disabled={isGeneratingInvite}
                                    >
                                        {isGeneratingInvite ? 'Sending Invitation...' : 'Send Invitation Email →'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* 0.1 APPROVE ONBOARDING REQUEST MODAL */}
            {showApproveModal && approvingRequest && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 480 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#065f46' }}>
                                    Approve Cafe Onboarding
                                </h2>
                                <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
                                    Activate store, create tenant credentials & dispatch official approval email
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowApproveModal(false)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, marginBottom: 14 }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{approvingRequest.businessName}</div>
                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: 2 }}>
                                {approvingRequest.ownerName} • {approvingRequest.email} • +91 {approvingRequest.phone}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: 2 }}>
                                Location: {approvingRequest.city || approvingRequest.address || 'India'}
                            </div>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.inputLabel}>Choose Initial Subscription Plan</label>
                            <select
                                className={styles.select}
                                value={approvePlan}
                                onChange={(e) => setApprovePlan(e.target.value)}
                            >
                                <option value="free_trial">14-Day Free Trial (₹0) - Recommended</option>
                                <option value="1_month">1 Month Starter (₹999 / 30 Days)</option>
                                <option value="6_months">6 Months Saver (₹4,999 / 180 Days)</option>
                                <option value="1_year">1 Year Ultimate Pro (₹10,999 / 365 Days)</option>
                            </select>
                        </div>

                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                onClick={() => setShowApproveModal(false)}
                                className={styles.cancelBtn}
                                disabled={isApproving}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleApproveRequest}
                                className={styles.saveBtn}
                                disabled={isApproving}
                                style={{ background: '#059669' }}
                            >
                                {isApproving ? 'Activating & Sending Email...' : 'Approve & Activate Cafe →'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 0.2 CAFE EXPLORE / DEEP DIVE ANALYTICS MODAL */}
            {showExploreModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.exploreModalContent}>
                        {/* Header */}
                        <div className={styles.exploreHeader}>
                            <div className={styles.exploreHeaderLeft}>
                                <div className={styles.exploreCafeIcon}>
                                    {exploreCafe?.name ? exploreCafe.name.charAt(0).toUpperCase() : 'C'}
                                </div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                                        {exploreCafe?.name} — Performance Deep Dive
                                    </h2>
                                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                                        {exploreCafe?.email} • +91 {exploreCafe?.phone || '—'} • Plan: {exploreCafe?.subscription?.plan ? exploreCafe.subscription.plan.replace('_', ' ').toUpperCase() : 'FREE TRIAL'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowExploreModal(false)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className={styles.exploreBody}>
                            {loadingExplore ? (
                                <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
                                    <RefreshCw size={28} className={styles.spinIcon} style={{ margin: '0 auto 12px' }} />
                                    <p style={{ margin: 0, fontSize: '13px' }}>Aggregating live revenue and order metrics from database...</p>
                                </div>
                            ) : exploreData ? (
                                <>
                                    {/* Top KPI Cards */}
                                    <div className={styles.exploreKpiGrid}>
                                        <div className={styles.exploreKpiCard}>
                                            <span className={styles.exploreKpiLabel}>Total Revenue</span>
                                            <span className={styles.exploreKpiValue}>
                                                ₹{Number(exploreData.summary?.totalRevenue || 0).toLocaleString('en-IN')}
                                            </span>
                                            <span className={styles.exploreKpiSub}>Lifetime Gross</span>
                                        </div>
                                        <div className={styles.exploreKpiCard}>
                                            <span className={styles.exploreKpiLabel}>Total Orders</span>
                                            <span className={styles.exploreKpiValue}>
                                                {Number(exploreData.summary?.totalOrders || 0).toLocaleString('en-IN')}
                                            </span>
                                            <span className={styles.exploreKpiSub}>Completed Sessions</span>
                                        </div>
                                        <div className={styles.exploreKpiCard}>
                                            <span className={styles.exploreKpiLabel}>Avg Order Value</span>
                                            <span className={styles.exploreKpiValue}>
                                                ₹{Number(exploreData.summary?.avgOrderValue || 0).toLocaleString('en-IN')}
                                            </span>
                                            <span className={styles.exploreKpiSub}>Per Dining Table</span>
                                        </div>
                                        <div className={styles.exploreKpiCard}>
                                            <span className={styles.exploreKpiLabel}>Today's Revenue</span>
                                            <span className={styles.exploreKpiValue} style={{ color: '#059669' }}>
                                                ₹{Number(exploreData.summary?.todayRevenue || 0).toLocaleString('en-IN')}
                                            </span>
                                            <span className={styles.exploreKpiSub} style={{ color: '#64748b' }}>
                                                {exploreData.summary?.todayOrders || 0} orders today
                                            </span>
                                        </div>
                                    </div>

                                    {/* Time Range Selector & Interactive Chart */}
                                    <div className={styles.exploreChartBox}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                            <div>
                                                <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                                                    Revenue & Order Velocity Trends
                                                </h3>
                                                <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>
                                                    Day-wise, week-wise, and yearly historical progression
                                                </p>
                                            </div>

                                            <div className={styles.timeRangeTabs}>
                                                <button
                                                    type="button"
                                                    className={`${styles.timeRangeBtn} ${exploreTimeRange === '7d' ? styles.timeRangeBtnActive : ''}`}
                                                    onClick={() => setExploreTimeRange('7d')}
                                                >
                                                    Last 7 Days (Day-wise)
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`${styles.timeRangeBtn} ${exploreTimeRange === '30d' ? styles.timeRangeBtnActive : ''}`}
                                                    onClick={() => setExploreTimeRange('30d')}
                                                >
                                                    Last 30 Days
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`${styles.timeRangeBtn} ${exploreTimeRange === 'yearly' ? styles.timeRangeBtnActive : ''}`}
                                                    onClick={() => setExploreTimeRange('yearly')}
                                                >
                                                    Yearly
                                                </button>
                                            </div>
                                        </div>

                                        {/* Chart Visualization */}
                                        {(() => {
                                            const chartList = exploreTimeRange === '7d'
                                                ? (exploreData.charts?.last7Days || [])
                                                : exploreTimeRange === '30d'
                                                    ? (exploreData.charts?.last30Days || [])
                                                    : (exploreData.charts?.yearly || []);

                                            const maxRev = Math.max(1, ...chartList.map(c => Number(c.revenue || 0)));

                                            return chartList.length === 0 ? (
                                                <div style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8', fontSize: '12px' }}>
                                                    No transaction records for this period yet.
                                                </div>
                                            ) : (
                                                <div className={styles.barsContainer}>
                                                    {chartList.map((item, idx) => {
                                                        const rev = Number(item.revenue || 0);
                                                        const heightPercent = Math.max(8, Math.round((rev / maxRev) * 100));

                                                        return (
                                                            <div key={idx} className={styles.barCol}>
                                                                <div
                                                                    className={styles.barPillar}
                                                                    style={{ height: `${heightPercent}%` }}
                                                                    title={`${item.label || item._id}: ₹${rev.toLocaleString('en-IN')} (${item.orders || 0} orders)`}
                                                                />
                                                                <span className={styles.barLabel}>
                                                                    {item.label ? item.label.split(',')[0] : (item._id || '').slice(-5)}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* Smart Plan Recommendation Card */}
                                    {exploreData.recommendation && (
                                        <div className={styles.recommendationCard}>
                                            <div>
                                                <div className={styles.recTitle}>
                                                    💡 Subscription Pricing Recommendation: {exploreData.recommendation.recommendedPlanName} (₹{exploreData.recommendation.suggestedPrice?.toLocaleString('en-IN')})
                                                </div>
                                                <p className={styles.recText}>
                                                    {exploreData.recommendation.reason} Estimated Monthly Run-rate: <strong>₹{exploreData.summary?.estimatedMonthlyRevenue?.toLocaleString('en-IN')}</strong> (~{exploreData.summary?.estimatedMonthlyOrders} orders/month).
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                className={styles.applyPlanBtn}
                                                onClick={() => {
                                                    setEditingTenant(exploreCafe);
                                                    setSelectedPlan(exploreData.recommendation.recommendedPlan);
                                                    setCustomPriceVal(exploreData.recommendation.suggestedPrice);
                                                    setSelectedOperatingMode(exploreCafe?.operatingMode || exploreCafe?.settings?.operatingMode || 'dine_in');
                                                    setCustomEndDateVal('');
                                                    setActivationModeVal('queue');
                                                    setShowExploreModal(false);
                                                    setShowPlanModal(true);
                                                }}
                                            >
                                                Apply Recommended Tier →
                                            </button>
                                        </div>
                                    )}

                                    {/* Operational Breakdown */}
                                    <div className={styles.exploreOpsGrid}>
                                        {/* Top Selling Dishes */}
                                        <div className={styles.exploreOpsCard}>
                                            <div className={styles.exploreOpsTitle}>
                                                <Sparkles size={14} color="#f59e0b" /> Top 5 Selling Dishes
                                            </div>
                                            {(exploreData.operational?.topDishes || []).length === 0 ? (
                                                <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>No item data recorded yet</p>
                                            ) : (
                                                exploreData.operational.topDishes.map((dish, i) => (
                                                    <div key={i} className={styles.opsRow}>
                                                        <span style={{ fontWeight: 600, color: '#334155' }}>{dish._id || 'Unknown Item'}</span>
                                                        <span style={{ color: '#059669', fontWeight: 700 }}>
                                                            {dish.quantity} sold (₹{Math.round(dish.revenue || 0).toLocaleString('en-IN')})
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>

                                        {/* Payment Methods */}
                                        <div className={styles.exploreOpsCard}>
                                            <div className={styles.exploreOpsTitle}>
                                                <CreditCard size={14} color="#4f46e5" /> Payment Method Breakdown
                                            </div>
                                            {(exploreData.operational?.paymentMethods || []).length === 0 ? (
                                                <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>No payment records yet</p>
                                            ) : (
                                                exploreData.operational.paymentMethods.map((pm, i) => (
                                                    <div key={i} className={styles.opsRow}>
                                                        <span style={{ fontWeight: 600, color: '#334155' }}>{pm._id}</span>
                                                        <span style={{ color: '#4f46e5', fontWeight: 700 }}>
                                                            {pm.count} orders (₹{Math.round(pm.revenue || 0).toLocaleString('en-IN')})
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: '#64748b' }}>
                                    <AlertTriangle size={32} color="#f59e0b" style={{ margin: '0 auto 10px' }} />
                                    <h4 style={{ margin: '0 0 6px', color: '#0f172a' }}>Analytics Temporarily Unavailable</h4>
                                    <p style={{ margin: '0 0 16px', fontSize: '13px' }}>Could not load realtime metrics for this cafe.</p>
                                    <button
                                        type="button"
                                        className={styles.saveBtn}
                                        onClick={() => handleExploreCafe(exploreCafe)}
                                    >
                                        Retry Loading
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: EDIT CAFE & USER DETAILS */}
            {showEditUserModal && editingUserTenant && (
                <div className={styles.modalOverlay} onClick={() => setShowEditUserModal(false)}>
                    <div
                        className={styles.modalContent}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            maxWidth: 640,
                            minHeight: 520,
                            padding: '24px 28px',
                            borderRadius: '24px',
                            boxShadow: '0 25px 70px rgba(15, 23, 42, 0.22)',
                            border: '1px solid #e2e8f0',
                            maxHeight: '92vh',
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column'
                        }}
                    >
                        {/* Modal Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>

                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                                            Edit Cafe & User Details
                                        </h2>

                                    </div>

                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowEditUserModal(false)}
                                style={{
                                    background: '#f1f5f9',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#64748b',
                                    width: 32,
                                    height: 32,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: '0.2s'
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Segmented Tab Navigation */}
                        <div style={{
                            background: '#f1f5f9',
                            padding: '4px',
                            borderRadius: '12px',
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '6px',
                            marginBottom: 20
                        }}>
                            <button
                                type="button"
                                onClick={() => setEditUserActiveTab('profile')}
                                style={{
                                    padding: '9px 14px',
                                    border: 'none',
                                    borderRadius: '9px',
                                    fontSize: '12.5px',
                                    fontWeight: editUserActiveTab === 'profile' ? 750 : 600,
                                    background: editUserActiveTab === 'profile' ? '#ffffff' : 'transparent',
                                    color: editUserActiveTab === 'profile' ? '#0f172a' : '#64748b',
                                    boxShadow: editUserActiveTab === 'profile' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                    transition: 'all 0.2s'
                                }}
                            >
                                <User size={15} color={editUserActiveTab === 'profile' ? '#4f46e5' : '#64748b'} />
                                Profile & Credentials
                            </button>

                            <button
                                type="button"
                                onClick={() => setEditUserActiveTab('plan')}
                                style={{
                                    padding: '9px 14px',
                                    border: 'none',
                                    borderRadius: '9px',
                                    fontSize: '12.5px',
                                    fontWeight: editUserActiveTab === 'plan' ? 750 : 600,
                                    background: editUserActiveTab === 'plan' ? '#ffffff' : 'transparent',
                                    color: editUserActiveTab === 'plan' ? '#0f172a' : '#64748b',
                                    boxShadow: editUserActiveTab === 'plan' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                    transition: 'all 0.2s'
                                }}
                            >
                                <Zap size={15} color={editUserActiveTab === 'plan' ? '#ea580c' : '#64748b'} />
                                Subscription & Features
                                <span style={{
                                    fontSize: '10.5px',
                                    padding: '1px 7px',
                                    borderRadius: '100px',
                                    background: '#eff6ff',
                                    color: '#2563eb',
                                    fontWeight: 700
                                }}>
                                    {editUserForm.plan.toUpperCase()}
                                </span>
                            </button>
                        </div>

                        <form onSubmit={handleSaveEditUser} style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                                {editUserActiveTab === 'profile' ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                        {/* 2-Column Grid for Cafe and Admin Name */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#334155', marginBottom: 5 }}>
                                                    Cafe / Restaurant Name *
                                                </label>
                                                <div style={{ position: 'relative' }}>
                                                    <Building size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                                    <input
                                                        type="text"
                                                        required
                                                        value={editUserForm.cafeName}
                                                        onChange={(e) => setEditUserForm({ ...editUserForm, cafeName: e.target.value })}
                                                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff', boxSizing: 'border-box' }}
                                                        placeholder="e.g. Cafee"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#334155', marginBottom: 5 }}>
                                                    Owner / Admin Name
                                                </label>
                                                <div style={{ position: 'relative' }}>
                                                    <User size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                                    <input
                                                        type="text"
                                                        value={editUserForm.adminName}
                                                        onChange={(e) => setEditUserForm({ ...editUserForm, adminName: e.target.value })}
                                                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff', boxSizing: 'border-box' }}
                                                        placeholder="e.g. Deepak"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* 2-Column Grid for Email and Mobile */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                            <div>
                                                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#334155', marginBottom: 5 }}>
                                                    Gmail / Email Address *
                                                </label>
                                                <div style={{ position: 'relative' }}>
                                                    <Mail size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                                    <input
                                                        type="email"
                                                        required
                                                        value={editUserForm.email}
                                                        onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                                                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff', boxSizing: 'border-box' }}
                                                        placeholder="owner@gmail.com"
                                                    />
                                                </div>
                                                <span style={{ fontSize: '10.5px', color: '#64748b', marginTop: 3, display: 'block' }}>
                                                    Credentials and notifications are dispatched to this email
                                                </span>
                                            </div>

                                            <div>
                                                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#334155', marginBottom: 5 }}>
                                                    Mobile Number
                                                </label>
                                                <div style={{ position: 'relative' }}>
                                                    <Phone size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                                    <input
                                                        type="tel"
                                                        maxLength={10}
                                                        value={editUserForm.phone}
                                                        onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value.replace(/\D/g, '') })}
                                                        style={{ width: '100%', padding: '9px 12px 9px 34px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff', boxSizing: 'border-box' }}
                                                        placeholder="10-digit mobile"
                                                    />
                                                </div>
                                                <span style={{ fontSize: '10.5px', color: '#64748b', marginTop: 3, display: 'block' }}>
                                                    Primary WhatsApp & SMS number
                                                </span>
                                            </div>
                                        </div>

                                        {/* Unified Password Management Card */}
                                        <div style={{
                                            background: '#f8fafc',
                                            border: '1.5px solid #e2e8f0',
                                            borderRadius: '16px',
                                            padding: '16px 18px',
                                            marginTop: 4
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 750, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <Lock size={15} color="#4f46e5" />
                                                    Password Management
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={isSendingResetEmail}
                                                    onClick={() => handleSendResetPasswordEmail(editingUserTenant)}
                                                    style={{
                                                        background: '#ffffff',
                                                        color: '#4f46e5',
                                                        border: '1.5px solid #c7d2fe',
                                                        borderRadius: '8px',
                                                        padding: '5px 12px',
                                                        fontSize: '11.5px',
                                                        fontWeight: 700,
                                                        cursor: isSendingResetEmail ? 'not-allowed' : 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 6,
                                                        whiteSpace: 'nowrap',
                                                        boxShadow: '0 1px 3px rgba(79, 70, 229, 0.08)'
                                                    }}
                                                >
                                                    <Send size={12} /> {isSendingResetEmail ? 'Dispatching...' : 'Dispatch Email Now'}
                                                </button>
                                            </div>

                                            <div style={{ position: 'relative' }}>
                                                <KeyRound size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                                <input
                                                    type={showEditPassword ? 'text' : 'password'}
                                                    value={editUserForm.password}
                                                    onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })}
                                                    placeholder="Enter new password (leave empty to keep current)"
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px 40px 10px 36px',
                                                        borderRadius: '10px',
                                                        border: '1px solid #cbd5e1',
                                                        fontSize: '13px',
                                                        background: '#ffffff',
                                                        boxSizing: 'border-box'
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowEditPassword(!showEditPassword)}
                                                    style={{
                                                        position: 'absolute',
                                                        right: 10,
                                                        top: '50%',
                                                        transform: 'translateY(-50%)',
                                                        background: 'transparent',
                                                        border: 'none',
                                                        cursor: 'pointer',
                                                        color: '#64748b',
                                                        padding: 4
                                                    }}
                                                    title={showEditPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showEditPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>

                                            {editUserForm.password && (
                                                <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: '12px', color: '#334155', cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={editUserForm.sendEmailNotification}
                                                        onChange={(e) => setEditUserForm({ ...editUserForm, sendEmailNotification: e.target.checked })}
                                                    />
                                                    <span>
                                                        Email these new credentials to <strong>{editUserForm.email}</strong> on save
                                                    </span>
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                        {/* Custom Subscription Plan Dropdown */}
                                        {(() => {
                                            const currentPlan = PLAN_OPTIONS.find(o => o.id === editUserForm.plan) || PLAN_OPTIONS[0];
                                            return (
                                                <div style={{ position: 'relative', width: '100%', maxWidth: '380px' }}>
                                                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#334155', marginBottom: 6 }}>
                                                        Active Subscription Plan
                                                    </label>

                                                    <div
                                                        onClick={() => setPlanDropdownOpen(!planDropdownOpen)}
                                                        style={{
                                                            width: '100%',
                                                            padding: '8px 12px',
                                                            borderRadius: '10px',
                                                            border: `1.5px solid ${planDropdownOpen ? '#4f46e5' : '#cbd5e1'}`,
                                                            background: '#ffffff',
                                                            boxSizing: 'border-box',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            boxShadow: planDropdownOpen ? '0 0 0 3px rgba(79, 70, 229, 0.12)' : '0 1px 2px rgba(0,0,0,0.03)',
                                                            transition: 'all 0.2s'
                                                        }}
                                                    >
                                                        <div style={{ minWidth: 0, textAlign: 'left', flex: 1, paddingRight: 8 }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'nowrap' }}>
                                                                <span style={{ fontWeight: 750, fontSize: '13px', color: '#0f172a', whiteSpace: 'nowrap' }}>
                                                                    {currentPlan.name}
                                                                </span>
                                                                <span style={{
                                                                    fontSize: '11px',
                                                                    fontWeight: 750,
                                                                    padding: '1px 6px',
                                                                    borderRadius: '5px',
                                                                    background: currentPlan.bgColor,
                                                                    color: currentPlan.accentColor,
                                                                    whiteSpace: 'nowrap'
                                                                }}>
                                                                    {currentPlan.price}
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: '10.5px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                                                                {currentPlan.desc}
                                                            </div>
                                                        </div>

                                                        <ChevronDown
                                                            size={17}
                                                            color="#64748b"
                                                            style={{
                                                                transform: planDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                                transition: 'transform 0.2s',
                                                                flexShrink: 0
                                                            }}
                                                        />
                                                    </div>

                                                    {/* Dropdown Menu Options (Clean 1-Frame, No Emojis, No Scroll) */}
                                                    {planDropdownOpen && (
                                                        <>
                                                            <div
                                                                onClick={() => setPlanDropdownOpen(false)}
                                                                style={{ position: 'fixed', inset: 0, zIndex: 998 }}
                                                            />
                                                            <div style={{
                                                                position: 'absolute',
                                                                top: 'calc(100% + 5px)',
                                                                left: 0,
                                                                right: 0,
                                                                background: '#ffffff',
                                                                borderRadius: '12px',
                                                                border: '1.5px solid #e2e8f0',
                                                                boxShadow: '0 16px 36px -6px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.04)',
                                                                zIndex: 999,
                                                                padding: '5px',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                gap: '3px'
                                                            }}>
                                                                {PLAN_OPTIONS.map(opt => {
                                                                    const isSelected = editUserForm.plan === opt.id;
                                                                    return (
                                                                        <div
                                                                            key={opt.id}
                                                                            onClick={() => {
                                                                                let pr = 499;
                                                                                if (opt.id === 'growth') pr = 799;
                                                                                if (opt.id === 'pro') pr = 999;
                                                                                if (opt.id === 'free_trial') pr = 0;
                                                                                if (opt.id === 'custom') {
                                                                                    pr = 499 + (editUserForm.customAddons || []).reduce((acc, k) => {
                                                                                        const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                                                        return acc + (ad?.price || 0);
                                                                                    }, 0);
                                                                                }
                                                                                setEditUserForm(prev => ({
                                                                                    ...prev,
                                                                                    plan: opt.id,
                                                                                    customPrice: pr,
                                                                                    trialFeatureMode: prev.trialFeatureMode || 'all'
                                                                                }));
                                                                                setPlanDropdownOpen(false);
                                                                            }}
                                                                            style={{
                                                                                padding: '7px 10px',
                                                                                borderRadius: '8px',
                                                                                background: isSelected ? opt.bgColor : 'transparent',
                                                                                border: `1px solid ${isSelected ? opt.accentColor + '35' : 'transparent'}`,
                                                                                cursor: 'pointer',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'space-between',
                                                                                transition: 'all 0.15s'
                                                                            }}
                                                                            onMouseEnter={(e) => {
                                                                                if (!isSelected) e.currentTarget.style.background = '#f8fafc';
                                                                            }}
                                                                            onMouseLeave={(e) => {
                                                                                if (!isSelected) e.currentTarget.style.background = 'transparent';
                                                                            }}
                                                                        >
                                                                            <div style={{ minWidth: 0, flex: 1, paddingRight: 6 }}>
                                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                                                                    <span style={{ fontWeight: 700, fontSize: '12.5px', color: '#0f172a', whiteSpace: 'nowrap' }}>
                                                                                        {opt.name}
                                                                                    </span>
                                                                                    <span style={{
                                                                                        fontSize: '10.5px',
                                                                                        fontWeight: 750,
                                                                                        color: opt.accentColor,
                                                                                        whiteSpace: 'nowrap'
                                                                                    }}>
                                                                                        {opt.price}
                                                                                    </span>
                                                                                </div>
                                                                                <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                                    {opt.desc}
                                                                                </div>
                                                                            </div>

                                                                            {isSelected && (
                                                                                <div style={{
                                                                                    width: 18,
                                                                                    height: 18,
                                                                                    borderRadius: '50%',
                                                                                    background: opt.accentColor,
                                                                                    color: '#ffffff',
                                                                                    display: 'flex',
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    flexShrink: 0
                                                                                }}>
                                                                                    <Check size={11} strokeWidth={3} />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            );
                                        })()}

                                        {/* Custom Add-ons 2-Column Grid (Perfect Responsive Fit, No Cut-Off) */}
                                        {editUserForm.plan === 'custom' && (
                                            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', width: '100%', boxSizing: 'border-box' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                                    <div style={{ fontSize: '12px', fontWeight: 750, color: '#1e293b' }}>
                                                        Custom Add-ons Builder
                                                    </div>
                                                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                                                        Base Starter Included (₹499/mo)
                                                    </span>
                                                </div>
                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                                    gap: 8,
                                                    width: '100%',
                                                    boxSizing: 'border-box'
                                                }}>
                                                    {CUSTOM_ADDONS.map(addon => {
                                                        const isChecked = (editUserForm.customAddons || []).includes(addon.id);
                                                        return (
                                                            <label
                                                                key={addon.id}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: 7,
                                                                    padding: '7px 9px',
                                                                    borderRadius: '8px',
                                                                    border: `1px solid ${isChecked ? '#93c5fd' : '#e2e8f0'}`,
                                                                    background: isChecked ? '#eff6ff' : '#ffffff',
                                                                    fontSize: '11.5px',
                                                                    color: '#1e293b',
                                                                    cursor: 'pointer',
                                                                    transition: '0.15s',
                                                                    minWidth: 0,
                                                                    boxSizing: 'border-box',
                                                                    width: '100%',
                                                                    overflow: 'hidden'
                                                                }}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isChecked}
                                                                    style={{ flexShrink: 0, margin: 0 }}
                                                                    onChange={(e) => {
                                                                        const prevList = editUserForm.customAddons || [];
                                                                        const nextList = e.target.checked
                                                                            ? [...prevList, addon.id]
                                                                            : prevList.filter(k => k !== addon.id);
                                                                        const newPrice = 499 + nextList.reduce((acc, k) => {
                                                                            const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                                            return acc + (ad?.price || 0);
                                                                        }, 0);
                                                                        setEditUserForm(prev => ({
                                                                            ...prev,
                                                                            customAddons: nextList,
                                                                            customPrice: newPrice
                                                                        }));
                                                                    }}
                                                                />
                                                                <span style={{ fontWeight: 600, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                    {addon.name}
                                                                </span>
                                                                <span style={{ color: '#2563eb', fontWeight: 750, fontSize: '11px', flexShrink: 0, marginLeft: 'auto' }}>
                                                                    +₹{addon.price}
                                                                </span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #e2e8f0', fontSize: '12px', fontWeight: 800, color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ color: '#64748b', fontSize: '11.5px' }}>Monthly Total</span>
                                                    <span style={{ color: '#047857', fontSize: '13px' }}>₹{editUserForm.customPrice}/month</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Free Trial Module Picker */}
                                        {editUserForm.plan === 'free_trial' && (
                                            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', width: '100%', boxSizing: 'border-box' }}>
                                                <div style={{ fontSize: '12px', fontWeight: 750, color: '#1e293b', marginBottom: 8 }}>
                                                    14-Day Free Trial Feature Access
                                                </div>
                                                <div style={{ display: 'flex', gap: 14, marginBottom: 10 }}>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                                                        <input
                                                            type="radio"
                                                            name="editTrialFeatureMode"
                                                            value="all"
                                                            checked={editUserForm.trialFeatureMode !== 'custom'}
                                                            onChange={() => setEditUserForm(prev => ({ ...prev, trialFeatureMode: 'all', customAddons: [] }))}
                                                        />
                                                        Full Access (All 16 Modules)
                                                    </label>
                                                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                                                        <input
                                                            type="radio"
                                                            name="editTrialFeatureMode"
                                                            value="custom"
                                                            checked={editUserForm.trialFeatureMode === 'custom'}
                                                            onChange={() => setEditUserForm(prev => ({ ...prev, trialFeatureMode: 'custom' }))}
                                                        />
                                                        Custom Features
                                                    </label>
                                                </div>
                                                {editUserForm.trialFeatureMode === 'custom' && (
                                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, paddingTop: 8, borderTop: '1px solid #e2e8f0', width: '100%', boxSizing: 'border-box' }}>
                                                        {CUSTOM_ADDONS.map(addon => {
                                                            const isChecked = (editUserForm.customAddons || []).includes(addon.id);
                                                            return (
                                                                <label key={addon.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 9px', borderRadius: '8px', border: '1px solid #e2e8f0', background: isChecked ? '#eff6ff' : '#ffffff', fontSize: '11.5px', color: '#1e293b', cursor: 'pointer', minWidth: 0, boxSizing: 'border-box', width: '100%', overflow: 'hidden' }}>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isChecked}
                                                                        style={{ flexShrink: 0, margin: 0 }}
                                                                        onChange={(e) => {
                                                                            const prevList = editUserForm.customAddons || [];
                                                                            const nextList = e.target.checked
                                                                                ? [...prevList, addon.id]
                                                                                : prevList.filter(k => k !== addon.id);
                                                                            setEditUserForm(prev => ({ ...prev, customAddons: nextList }));
                                                                        }}
                                                                    />
                                                                    <span style={{ fontWeight: 600, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{addon.name}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Customer Order Verification Toggle Card */}
                                        <div style={{
                                            background: '#f8fafc',
                                            padding: '14px 16px',
                                            borderRadius: '14px',
                                            border: '1px solid #e2e8f0',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: 14
                                        }}>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '12.5px', fontWeight: 750, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                    <span style={{
                                                        fontSize: '10.5px',
                                                        padding: '2px 8px',
                                                        borderRadius: '100px',
                                                        background: editUserForm.enableCustomerOtp ? '#ecfdf5' : '#fef2f2',
                                                        color: editUserForm.enableCustomerOtp ? '#059669' : '#dc2626',
                                                        fontWeight: 700,
                                                        border: `1px solid ${editUserForm.enableCustomerOtp ? '#a7f3d0' : '#fecaca'}`
                                                    }}>
                                                        {editUserForm.enableCustomerOtp ? 'SMS OTP & GOOGLE ACTIVE' : 'GUEST ORDERS ALLOWED'}
                                                    </span>
                                                </div>

                                            </div>
                                            <label style={{ position: 'relative', display: 'inline-block', width: 42, height: 24, flexShrink: 0, cursor: 'pointer' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(editUserForm.enableCustomerOtp)}
                                                    onChange={(e) => setEditUserForm({ ...editUserForm, enableCustomerOtp: e.target.checked })}
                                                    style={{ opacity: 0, width: 0, height: 0, margin: 0 }}
                                                />
                                                <span style={{
                                                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                                                    background: editUserForm.enableCustomerOtp ? '#10b981' : '#cbd5e1',
                                                    borderRadius: 24, transition: '0.25s'
                                                }}>
                                                    <span style={{
                                                        position: 'absolute', content: '""', height: 18, width: 18,
                                                        left: editUserForm.enableCustomerOtp ? 21 : 3,
                                                        bottom: 3, background: 'white', borderRadius: '50%', transition: '0.25s',
                                                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                                    }} />
                                                </span>
                                            </label>
                                        </div>

                                        {/* Active Plan Detected: Recharge Activation Timing (Queue vs Overwrite) */}
                                        {(() => {
                                            const activeSub = editingUserTenant?.subscription;
                                            const isPlanActive = Boolean(activeSub?.isActive && activeSub?.endDate && new Date(activeSub.endDate) > new Date());
                                            if (!isPlanActive) return null;
                                            return (
                                                <div style={{ background: '#f0fdf4', padding: '14px 16px', borderRadius: '14px', border: '1px solid #bbf7d0' }}>
                                                    <div style={{ fontSize: '12px', fontWeight: 750, color: '#166534', marginBottom: 5 }}>
                                                        Active Plan Chal Raha Hai: {activeSub.plan?.toUpperCase()} (Expires: {new Date(activeSub.endDate).toLocaleDateString('en-IN')})
                                                    </div>
                                                    <div style={{ fontSize: '11.5px', color: '#374151', marginBottom: 8 }}>
                                                        Naya recharge kab start karna hai?
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '12px', color: '#1e293b', cursor: 'pointer' }}>
                                                            <input
                                                                type="radio"
                                                                name="editUserActivationMode"
                                                                value="queue"
                                                                checked={editUserForm.activationMode !== 'overwrite'}
                                                                onChange={() => setEditUserForm({ ...editUserForm, activationMode: 'queue' })}
                                                                style={{ marginTop: 2 }}
                                                            />
                                                            <div>
                                                                <strong>Continue / Waiting Queue (Recommended)</strong>
                                                                <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                    Purana plan {new Date(activeSub.endDate).toLocaleDateString('en-IN')} tak chalta rahega. Naya plan waiting me rahega aur purana khatam hote hi automatic start hoga.
                                                                </div>
                                                            </div>
                                                        </label>
                                                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '12px', color: '#1e293b', cursor: 'pointer' }}>
                                                            <input
                                                                type="radio"
                                                                name="editUserActivationMode"
                                                                value="overwrite"
                                                                checked={editUserForm.activationMode === 'overwrite'}
                                                                onChange={() => setEditUserForm({ ...editUserForm, activationMode: 'overwrite' })}
                                                                style={{ marginTop: 2 }}
                                                            />
                                                            <div>
                                                                <strong>Overwrite Immediately (तुरंत चालू करें)</strong>
                                                                <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                                    Purane plan ko abhi expire karke naya plan aaj se hi activate kar diya jayega.
                                                                </div>
                                                            </div>
                                                        </label>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer Actions */}
                            <div style={{
                                marginTop: 20,
                                paddingTop: 16,
                                borderTop: '1px solid #f1f5f9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                gap: 10
                            }}>

                                <button
                                    type="submit"
                                    disabled={isSavingUser}
                                    className={styles.saveBtn}
                                    style={{ padding: '9px 22px', borderRadius: '10px', fontSize: '12.5px', fontWeight: 750 }}
                                >
                                    {isSavingUser ? 'Saving Changes...' : 'Save & Update Details'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: RESET PASSWORD RESULT */}
            {showResetResultModal && resetResultInfo && (
                <div className={styles.modalOverlay} onClick={() => setShowResetResultModal(false)}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
                        <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#dcfce7', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                            <CheckCircle2 size={24} />
                        </div>
                        <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', color: '#0f172a' }}>
                            Password Reset Email Sent!
                        </h3>
                        <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
                            A password reset notification with temporary credentials was dispatched to <strong>{resetResultInfo.email}</strong>.
                        </p>

                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', marginBottom: 16 }}>
                            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginBottom: 4 }}>
                                Temporary Password Assigned:
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                <code style={{ fontSize: '18px', fontWeight: 800, color: '#047857', letterSpacing: '1.5px' }}>
                                    {resetResultInfo.tempPassword}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigator.clipboard.writeText(resetResultInfo.tempPassword);
                                        toast.success('Temporary password copied to clipboard!');
                                    }}
                                    style={{ background: '#e2e8f0', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '11px', fontWeight: 600 }}
                                >
                                    <Copy size={12} /> Copy
                                </button>
                            </div>
                        </div>

                        <button
                            type="button"
                            className={styles.saveBtn}
                            onClick={() => setShowResetResultModal(false)}
                            style={{ width: '100%' }}
                        >
                            Done
                        </button>
                    </div>
                </div>
            )}

            {/* MODAL 1: ONBOARD NEW CAFE */}
            {showOnboardModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 540 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600 }}>Onboard New Cafe Outlet</h2>
                                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>Setup cafe credentials, custom logo, and instant subscription</p>
                            </div>
                            <button type="button" onClick={() => setShowOnboardModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleOnboardSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

                            {/* Cafe Name & Owner Name */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Cafe / Business Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Royal Bistro"
                                        value={onboardForm.businessName}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, businessName: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Admin Owner Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Vikram Sharma"
                                        value={onboardForm.adminName}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, adminName: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>

                            {/* Email & Password */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Admin Login Email *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="admin@royalbistro.com"
                                        value={onboardForm.email}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Account Password *
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        placeholder="Min 6 chars"
                                        value={onboardForm.password}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>

                            {/* Phone & Address */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Mobile Number
                                    </label>
                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        placeholder="10-digit Mobile Number"
                                        value={onboardForm.phone}
                                        onKeyDown={(e) => {
                                            if (!/[0-9]/.test(e.key) && !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
                                                e.preventDefault();
                                            }
                                        }}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                        Address / Location
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Connaught Place, New Delhi"
                                        value={onboardForm.address}
                                        onChange={(e) => setOnboardForm({ ...onboardForm, address: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                                    />
                                </div>
                            </div>

                            {/* Cafe Logo Upload Dropzone (Replaces URL fields) */}
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                    Cafe Logo
                                </label>
                                <div className={styles.logoDropzone}>
                                    {onboardForm.logo ? (
                                        <img src={onboardForm.logo} alt="Preview" className={styles.logoThumb} />
                                    ) : (
                                        <div className={styles.logoPlaceholder}>
                                            <Building size={22} />
                                        </div>
                                    )}
                                    <div className={styles.logoUploadInfo}>
                                        <div className={styles.logoUploadTitle}>
                                            <Upload size={14} /> <span>{onboardForm.logo ? 'Change Cafe Logo' : 'Upload Cafe Logo'}</span>
                                        </div>
                                        <div className={styles.logoUploadSubtitle}>PNG, JPG, SVG or WebP (Max 5MB)</div>
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleLogoUpload}
                                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                                    />
                                    {onboardForm.logo && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setOnboardForm(prev => ({ ...prev, logo: '' }));
                                            }}
                                            className={styles.logoRemoveBtn}
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Subscription Plan Selection */}
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                    Initial Subscription Plan
                                </label>
                                <select
                                    className={styles.select}
                                    style={{ margin: 0, padding: '9px 12px', fontSize: '13px' }}
                                    value={onboardForm.plan}
                                    onChange={(e) => {
                                        const p = e.target.value;
                                        let pr = 499;
                                        if (p === 'growth') pr = 799;
                                        if (p === 'pro') pr = 999;
                                        if (p === 'custom') {
                                            pr = 499 + onboardCustomAddons.reduce((acc, k) => {
                                                const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                return acc + (ad?.price || 0);
                                            }, 0);
                                        }
                                        if (p === 'free_trial') pr = 0;
                                        setOnboardForm({ ...onboardForm, plan: p, customPrice: pr });
                                    }}
                                >
                                    <option value="starter">Starter Plan @ ₹499/mo (Base Counter POS)</option>
                                    <option value="growth">Growth Plan ★ @ ₹799/mo (Starter + Table Suite + Khata + Item Summary)</option>
                                    <option value="pro">Pro Plan ■ @ ₹999/mo (All 16 Modules Unlocked)</option>
                                    <option value="custom">Custom Plan (Base ₹499 + Selected Add-ons)</option>
                                    <option value="free_trial">14-Day Free Trial @ ₹0</option>
                                </select>
                            </div>

                            {/* Custom Plan Add-ons Builder if Custom is Selected */}
                            {onboardForm.plan === 'custom' && (
                                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
                                        Select Modular Add-ons (Base Starter: ₹499)
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                                        {CUSTOM_ADDONS.map(addon => {
                                            const isChecked = onboardCustomAddons.includes(addon.id);
                                            return (
                                                <label key={addon.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={(e) => {
                                                            let next;
                                                            if (e.target.checked) next = [...onboardCustomAddons, addon.id];
                                                            else next = onboardCustomAddons.filter(k => k !== addon.id);
                                                            setOnboardCustomAddons(next);
                                                            const newPr = 499 + next.reduce((acc, k) => {
                                                                const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                                return acc + (ad?.price || 0);
                                                            }, 0);
                                                            setOnboardForm(prev => ({ ...prev, customPrice: newPr }));
                                                        }}
                                                    />
                                                    <span style={{ fontWeight: 600 }}>{addon.name}</span>
                                                    <span style={{ marginLeft: 'auto', color: '#2563eb', fontWeight: 700 }}>+₹{addon.price}/mo</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid #e2e8f0', fontSize: 12, fontWeight: 800, color: '#0f172a', textAlign: 'right' }}>
                                        Calculated Custom Total: ₹{onboardForm.customPrice}/month
                                    </div>
                                </div>
                            )}

                            <div className={styles.modalActions} style={{ marginTop: 8 }}>
                                <button type="button" onClick={() => setShowOnboardModal(false)} className={styles.cancelBtn}>Cancel</button>
                                <button type="submit" disabled={isOnboarding} className={styles.saveBtn}>
                                    {isOnboarding ? 'Onboarding...' : 'Confirm & Create Cafe'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: MANAGE & ACTIVATE PLAN */}
            {showPlanModal && editingTenant && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 600 }}>Manage Cafe Plan</h2>
                            <button type="button" onClick={() => setShowPlanModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                                <X size={20} />
                            </button>
                        </div>
                        <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b' }}>
                            Activate or update subscription plan for <strong>{editingTenant.name}</strong>.
                        </p>

                        <form onSubmit={handleActivatePlan} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                    Select Plan Tier
                                </label>
                                <select
                                    className={styles.select}
                                    style={{ margin: 0, padding: '12px' }}
                                    value={selectedPlan}
                                    onChange={(e) => {
                                        const p = e.target.value;
                                        setSelectedPlan(p);
                                        let pr = 499;
                                        if (p === 'growth') pr = 799;
                                        if (p === 'pro') pr = 999;
                                        if (p === 'custom') {
                                            pr = 499 + planModalCustomAddons.reduce((acc, k) => {
                                                const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                return acc + (ad?.price || 0);
                                            }, 0);
                                        }
                                        if (p === 'free_trial') pr = 0;
                                        setCustomPriceVal(pr);
                                    }}
                                >
                                    <option value="starter">Starter Plan (₹499/mo) — Counter POS, Menu, Orders, Dashboard, Settings</option>
                                    <option value="growth">Growth Plan ★ (₹799/mo) — Starter + Table Suite (QR, KDS, Temp, Layout) + Khata + Item Summary</option>
                                    <option value="pro">Pro Plan ■ (₹999/mo) — All 16 Modules Unlocked</option>
                                    <option value="custom">Custom Plan (Base ₹499 + Modular Add-ons)</option>
                                    <option value="free_trial">14-Day Free Trial (₹0)</option>
                                </select>
                            </div>

                            {/* Custom Plan Add-ons Builder if Custom is Selected */}
                            {selectedPlan === 'custom' && (
                                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
                                        Toggle Add-on Modules (Base Starter: ₹499)
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                                        {CUSTOM_ADDONS.map(addon => {
                                            const isChecked = planModalCustomAddons.includes(addon.id);
                                            return (
                                                <label key={addon.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={(e) => {
                                                            let next;
                                                            if (e.target.checked) next = [...planModalCustomAddons, addon.id];
                                                            else next = planModalCustomAddons.filter(k => k !== addon.id);
                                                            setPlanModalCustomAddons(next);
                                                            const newPr = 499 + next.reduce((acc, k) => {
                                                                const ad = CUSTOM_ADDONS.find(a => a.id === k);
                                                                return acc + (ad?.price || 0);
                                                            }, 0);
                                                            setCustomPriceVal(newPr);
                                                        }}
                                                    />
                                                    <span style={{ fontWeight: 600 }}>{addon.name}</span>
                                                    <span style={{ marginLeft: 'auto', color: '#2563eb', fontWeight: 700 }}>+₹{addon.price}/mo</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid #e2e8f0', fontSize: 12, fontWeight: 800, color: '#0f172a', textAlign: 'right' }}>
                                        Calculated Price: ₹{customPriceVal}/month
                                    </div>
                                </div>
                            )}

                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 550, color: '#334155', marginBottom: 4 }}>
                                    Price (₹)
                                </label>
                                <input
                                    type="number"
                                    value={customPriceVal}
                                    onChange={(e) => setCustomPriceVal(Number(e.target.value))}
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                                />
                            </div>

                            {/* Active Plan Detected: Recharge Activation Timing (Queue vs Overwrite) */}
                            {(() => {
                                const activeSub = editingTenant?.subscription;
                                const isPlanActive = Boolean(activeSub?.isActive && activeSub?.endDate && new Date(activeSub.endDate) > new Date());
                                if (!isPlanActive) return null;
                                return (
                                    <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#166534', marginBottom: 5 }}>
                                            Active Plan Chal Raha Hai: {activeSub.plan?.toUpperCase()} (Ends: {new Date(activeSub.endDate).toLocaleDateString('en-IN')})
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#374151', marginBottom: 8 }}>
                                            Naya plan kaise apply karna hai?
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '12px', color: '#1e293b', cursor: 'pointer' }}>
                                                <input
                                                    type="radio"
                                                    name="planModalActivationMode"
                                                    value="queue"
                                                    checked={activationModeVal === 'queue'}
                                                    onChange={() => setActivationModeVal('queue')}
                                                    style={{ marginTop: 2 }}
                                                />
                                                <div>
                                                    <strong>Continue / Waiting Queue (Recommended)</strong>
                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                        Purana plan {new Date(activeSub.endDate).toLocaleDateString('en-IN')} tak chalta rahega. Naya plan waiting me rahega aur automatic chalu hoga.
                                                    </div>
                                                </div>
                                            </label>
                                            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '12px', color: '#1e293b', cursor: 'pointer' }}>
                                                <input
                                                    type="radio"
                                                    name="planModalActivationMode"
                                                    value="overwrite"
                                                    checked={activationModeVal === 'overwrite'}
                                                    onChange={() => setActivationModeVal('overwrite')}
                                                    style={{ marginTop: 2 }}
                                                />
                                                <div>
                                                    <strong>Overwrite Immediately (तुरंत चालू करें)</strong>
                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                                        Purana plan turant expire ho jayega aur naya plan aaj se hi activate hoga.
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                );
                            })()}

                            <div className={styles.modalActions} style={{ marginTop: 12 }}>
                                <button type="button" onClick={() => setShowPlanModal(false)} className={styles.cancelBtn}>Cancel</button>
                                <button type="submit" disabled={isUpdatingPlan} className={styles.saveBtn}>
                                    {isUpdatingPlan ? 'Activating...' : 'Activate Plan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: SUBSCRIPTION HISTORY VIEW */}
            {showHistoryModal && historyTenant && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 740 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 600 }}>Subscription History</h2>
                            <button type="button" onClick={() => setShowHistoryModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                                <X size={20} />
                            </button>
                        </div>
                        <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#64748b' }}>
                            Historical plan activations and changes for <strong>{historyTenant.name}</strong>
                        </p>

                        <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                            <table className={styles.table} style={{ fontSize: '12px' }}>
                                <thead>
                                    <tr>
                                        <th>Plan Name</th>
                                        <th>Price</th>
                                        <th>Start Date</th>
                                        <th>End Date</th>
                                        <th>Status</th>
                                        <th style={{ textAlign: 'right' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loadingHistory ? (
                                        <tr>
                                            <td colSpan={6} style={{ textAlign: 'center', padding: '0' }}>
                                                <div className={styles.tableLoaderContainer}>
                                                    <div className={styles.tableSpinnerRing}></div>
                                                    <span className={styles.tableLoaderText}>Loading subscription history...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (!tenantHistoryLogs || tenantHistoryLogs.length === 0) ? (
                                        <tr>
                                            <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                                                No subscription history logged yet.
                                            </td>
                                        </tr>
                                    ) : (() => {
                                        // Logs are newest-first: pick the first (latest) valid un-expired plan as ACTIVE
                                        const now = new Date();
                                        const isSubActive = Boolean(historyTenant?.subscription?.isActive !== false);
                                        let activeIndex = -1;
                                        if (isSubActive) {
                                            for (let i = 0; i < tenantHistoryLogs.length; i++) {
                                                const item = tenantHistoryLogs[i];
                                                const s = (item.status || '').toLowerCase();
                                                const end = item.endDate ? new Date(item.endDate) : null;
                                                if (s !== 'deactivated' && s !== 'queued' && s !== 'waiting' && s !== 'superseded' && (!end || end >= now)) {
                                                    activeIndex = i;
                                                    break;
                                                }
                                            }
                                        }

                                        return tenantHistoryLogs.map((log, idx) => {
                                            const s = (log.status || '').toLowerCase();
                                            const isThisActive = (idx === activeIndex);

                                            let badgeText = 'EXPIRED';
                                            let bg = '#f1f5f9';
                                            let text = '#64748b';

                                            if (s === 'queued' || s === 'waiting') {
                                                badgeText = 'WAITING';
                                                bg = '#fef3c7';
                                                text = '#92400e';
                                            } else if (s === 'deactivated') {
                                                badgeText = 'DEACTIVATED';
                                                bg = '#fee2e2';
                                                text = '#dc2626';
                                            } else if (isThisActive) {
                                                badgeText = 'ACTIVE';
                                                bg = '#dcfce7';
                                                text = '#166534';
                                            } else {
                                                badgeText = 'EXPIRED';
                                                bg = '#f1f5f9';
                                                text = '#64748b';
                                            }

                                            return (
                                                <tr key={idx}>
                                                    <td style={{ fontWeight: 500 }}>{log.plan}</td>
                                                    <td>₹{log.price}</td>
                                                    <td>{log.startDate ? new Date(log.startDate).toLocaleDateString('en-IN') : 'N/A'}</td>
                                                    <td>{log.endDate ? new Date(log.endDate).toLocaleDateString('en-IN') : 'N/A'}</td>
                                                    <td>
                                                        <span
                                                            className={styles.badge}
                                                            style={{
                                                                background: bg,
                                                                color: text,
                                                                fontWeight: 700,
                                                                padding: '3px 8px',
                                                                borderRadius: '6px'
                                                            }}
                                                            title={log.notes || undefined}
                                                        >
                                                            {badgeText}
                                                        </span>
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        {(s === 'queued' || s === 'waiting') ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRevokePlanFromHistory(log, false)}
                                                                style={{
                                                                    background: '#fef2f2',
                                                                    color: '#dc2626',
                                                                    border: '1px solid #fecaca',
                                                                    borderRadius: '6px',
                                                                    padding: '3px 9px',
                                                                    fontSize: '11px',
                                                                    fontWeight: 700,
                                                                    cursor: 'pointer'
                                                                }}
                                                                title="Revoke mistaken queued plan"
                                                            >
                                                                Revoke
                                                            </button>
                                                        ) : isThisActive ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRevokePlanFromHistory(log, true)}
                                                                style={{
                                                                    background: '#fffbeb',
                                                                    color: '#b45309',
                                                                    border: '1px solid #fde68a',
                                                                    borderRadius: '6px',
                                                                    padding: '3px 9px',
                                                                    fontSize: '11px',
                                                                    fontWeight: 700,
                                                                    cursor: 'pointer'
                                                                }}
                                                                title="Deactivate active plan immediately"
                                                            >
                                                                Deactivate
                                                            </button>
                                                        ) : (
                                                            <span style={{ color: '#94a3b8' }}>—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        });
                                    })()}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ marginTop: 20, textAlign: 'right' }}>
                            <button type="button" onClick={() => setShowHistoryModal(false)} className={styles.cancelBtn}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {/* DEACTIVATE PLAN / SET IN-BETWEEN LIFE MODAL */}
            {deactivateModalTenant && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 520 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: '50%',
                                    background: '#fef3c7',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#d97706'
                                }}>
                                    <PowerOff size={20} />
                                </div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                                        Deactivate Plan & Set Life
                                    </h2>
                                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                                        Cafe: <strong>{deactivateModalTenant.name}</strong>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDeactivateModalTenant(null)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Current Plan Summary Card */}
                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px', marginBottom: 16 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                                <div>
                                    Active Plan: <strong>{(deactivateModalTenant.subscription?.plan || 'Plan').toUpperCase()}</strong>
                                </div>
                                <div>
                                    Plan Price: <strong>₹{deactivateModalTenant.subscription?.price || 0}</strong>
                                </div>
                                <div>
                                    Started: <strong>{deactivateModalTenant.subscription?.startDate ? new Date(deactivateModalTenant.subscription.startDate).toLocaleDateString('en-IN') : 'N/A'}</strong>
                                </div>
                                <div>
                                    Current End Date: <strong style={{ color: '#2563eb' }}>{deactivateModalTenant.subscription?.endDate ? new Date(deactivateModalTenant.subscription.endDate).toLocaleDateString('en-IN') : 'N/A'}</strong>
                                </div>
                            </div>
                        </div>

                        {/* Deactivation Mode Options */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                            {/* Option 1: Immediate Deactivation */}
                            <label style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 10,
                                padding: '14px',
                                borderRadius: '12px',
                                border: `1.5px solid ${deactivateMode === 'immediate' ? '#f59e0b' : '#e2e8f0'}`,
                                background: deactivateMode === 'immediate' ? '#fffbeb' : '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}>
                                <input
                                    type="radio"
                                    name="deactOption"
                                    value="immediate"
                                    checked={deactivateMode === 'immediate'}
                                    onChange={() => setDeactivateMode('immediate')}
                                    style={{ marginTop: 3 }}
                                />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: '13px', color: '#92400e' }}>
                                        Deactivate Immediately
                                    </div>
                                    <div style={{ fontSize: '11.5px', color: '#78350f', marginTop: 3, lineHeight: 1.4 }}>
                                        {(() => {
                                            const ref = calculateRefundDetails(deactivateModalTenant.subscription);
                                            return (
                                                <span style={{ display: 'block', marginTop: 3, fontWeight: 600 }}>
                                                    Pro-Rata Refund Due: ₹{ref.refundAmount} ({ref.remainingDays} days pending).
                                                </span>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </label>

                            {/* Option 2: Set In-Between Deactivation Date (Half Payment / Custom Life) */}
                            <label style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 10,
                                padding: '14px',
                                borderRadius: '12px',
                                border: `1.5px solid ${deactivateMode === 'scheduled' ? '#2563eb' : '#e2e8f0'}`,
                                background: deactivateMode === 'scheduled' ? '#eff6ff' : '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}>
                                <input
                                    type="radio"
                                    name="deactOption"
                                    value="scheduled"
                                    checked={deactivateMode === 'scheduled'}
                                    onChange={() => setDeactivateMode('scheduled')}
                                    style={{ marginTop: 3 }}
                                />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: '13px', color: '#1e40af' }}>
                                        Set In-Between Deactivation Date
                                    </div>


                                    {deactivateMode === 'scheduled' && (
                                        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #bfdbfe' }}>
                                            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 650, color: '#1e293b', marginBottom: 5 }}>
                                                New Deactivation Date Chunein:
                                            </label>
                                            <input
                                                type="date"
                                                value={deactivationDateVal}
                                                onChange={(e) => setDeactivationDateVal(e.target.value)}
                                                min={new Date().toISOString().split('T')[0]}
                                                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #60a5fa', fontSize: '13px', background: '#ffffff', boxSizing: 'border-box' }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </label>
                        </div>

                        {/* Modal Footer Actions */}
                        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                onClick={() => setDeactivateModalTenant(null)}
                                className={styles.cancelBtn}
                                style={{ padding: '9px 18px' }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeactivating || (deactivateMode === 'scheduled' && !deactivationDateVal)}
                                onClick={handleSubmitDeactivate}
                                style={{
                                    padding: '9px 20px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: deactivateMode === 'immediate' ? '#d97706' : '#2563eb',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                }}
                            >
                                {isDeactivating ? 'Updating...' : (deactivateMode === 'immediate' ? 'Yes, Deactivate Now' : 'Save Deactivation Date')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 4: LOGOUT CONFIRMATION MODAL */}
            {showLogoutModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: 420, textAlign: 'center', padding: '2.2rem 2rem' }}>
                        <div style={{
                            width: 60,
                            height: 60,
                            borderRadius: '50%',
                            background: '#fee2e2',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 1.25rem auto'
                        }}>
                            <LogOut size={28} />
                        </div>
                        <h2 style={{ margin: '0 0 8px 0', fontSize: '1.35rem', fontWeight: 600, color: '#0f172a' }}>
                            Confirm Sign Out
                        </h2>
                        <p style={{ margin: '0 0 1.75rem 0', fontSize: '13.5px', color: '#64748b', lineHeight: 1.5 }}>
                            Are you sure you really want to log out from the Super Admin dashboard?
                        </p>
                        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                            <button
                                type="button"
                                onClick={() => setShowLogoutModal(false)}
                                className={styles.cancelBtn}
                                style={{ flex: 1, padding: '10px 16px' }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowLogoutModal(false);
                                    handleLogout();
                                }}
                                style={{
                                    flex: 1,
                                    padding: '10px 16px',
                                    background: '#dc2626',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '10px',
                                    fontWeight: 550,
                                    fontSize: '0.85rem',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)'
                                }}
                            >
                                Yes, Sign Out
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 5: TICKET REVIEW & REAL-TIME RESOLUTION */}
            {selectedTicket && (
                <div className={styles.modalOverlay} onClick={() => setSelectedTicket(null)}>
                    <div className={styles.modalContent} style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: '#0f172a' }}>
                                        Ticket #{selectedTicket.ticketNumber}
                                    </h2>
                                    <span style={{
                                        fontSize: '11px',
                                        fontWeight: 550,
                                        padding: '2px 8px',
                                        borderRadius: '100px',
                                        background: selectedTicket.priority === 'urgent' ? '#fee2e2' : selectedTicket.priority === 'high' ? '#fef3c7' : '#f0fdf4',
                                        color: selectedTicket.priority === 'urgent' ? '#dc2626' : selectedTicket.priority === 'high' ? '#d97706' : '#16a34a'
                                    }}>
                                        {selectedTicket.priority.toUpperCase()}
                                    </span>
                                </div>
                                <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                                    Reported by <strong>{selectedTicket.tenantName}</strong> • {new Date(selectedTicket.createdAt).toLocaleString()}
                                </p>
                            </div>
                            <button type="button" onClick={() => setSelectedTicket(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
                            <div style={{ fontSize: '12px', fontWeight: 500, color: '#475569', marginBottom: '4px' }}>
                                CATEGORY: <span style={{ color: '#0f172a' }}>{selectedTicket.category}</span>
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 550, color: '#0f172a', marginBottom: '8px' }}>
                                {selectedTicket.subject}
                            </div>
                            <div style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                                {selectedTicket.description}
                            </div>

                            {/* Contact Details */}
                            <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '16px', fontSize: '12px', color: '#64748b' }}>
                                {selectedTicket.contactPhone && (
                                    <div>📞 Phone: <strong style={{ color: '#0f172a' }}>{selectedTicket.contactPhone}</strong></div>
                                )}
                                {selectedTicket.contactEmail && (
                                    <div>✉️ Email: <strong style={{ color: '#0f172a' }}>{selectedTicket.contactEmail}</strong></div>
                                )}
                            </div>
                        </div>

                        {/* Screenshot Attachment */}
                        {selectedTicket.screenshotUrl && (
                            <div style={{ marginBottom: '14px' }}>
                                <div style={{ fontSize: '12px', fontWeight: 500, color: '#475569', marginBottom: '6px' }}>Attached Screenshot:</div>
                                <div
                                    style={{ width: '120px', height: '90px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                                    onClick={() => setViewingScreenshot(selectedTicket.screenshotUrl)}
                                >
                                    <img src={selectedTicket.screenshotUrl} alt="Issue screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                            </div>
                        )}

                        {/* Resolution & Status Update Box */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 500, color: '#334155' }}>
                                Platform Admin Resolution Notes
                            </label>
                            <textarea
                                rows={3}
                                placeholder="Explain what fix was applied or reply to the cafe team..."
                                value={ticketAdminNotes}
                                onChange={(e) => setTicketAdminNotes(e.target.value)}
                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', fontFamily: 'inherit', boxSizing: 'border-box' }}
                            />
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                            <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                    type="button"
                                    disabled={isUpdatingTicket}
                                    onClick={() => handleUpdateTicketStatus(selectedTicket._id, 'in_progress')}
                                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #fcd34d', background: '#fffbeb', color: '#d97706', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                                >
                                    Mark In Progress
                                </button>
                                <button
                                    type="button"
                                    disabled={isUpdatingTicket}
                                    onClick={() => handleUpdateTicketStatus(selectedTicket._id, 'resolved')}
                                    style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '12px', fontWeight: 550, cursor: 'pointer' }}
                                >
                                    ✅ Mark Resolved
                                </button>
                                <button
                                    type="button"
                                    disabled={isUpdatingTicket}
                                    onClick={() => handleUpdateTicketStatus(selectedTicket._id, 'closed')}
                                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#64748b', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                                >
                                    Close Ticket
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedTicket(null)}
                                className={styles.cancelBtn}
                                style={{ padding: '8px 16px', fontSize: '12px' }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 6: SCREENSHOT FULL PREVIEW */}
            {viewingScreenshot && (
                <div className={styles.modalOverlay} onClick={() => setViewingScreenshot(null)}>
                    <div style={{ position: 'relative', maxWidth: '85vw', maxHeight: '85vh', background: '#000', borderRadius: '12px', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            onClick={() => setViewingScreenshot(null)}
                            style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.7)', border: 'none', color: '#fff', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                            <X size={18} />
                        </button>
                        <img src={viewingScreenshot} alt="Full screenshot preview" style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: '85vh' }} />
                    </div>
                </div>
            )}

            {/* MODAL 7: CUSTOM UI CONFIRMATION POPUP */}
            {confirmModal.isOpen && (
                <div className={styles.modalOverlay} onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}>
                    <div
                        className={styles.modalContent}
                        style={{
                            maxWidth: 420,
                            textAlign: 'center',
                            padding: '1.75rem 1.6rem',
                            borderRadius: '16px',
                            background: '#ffffff',
                            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
                            border: '1px solid #e2e8f0'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{
                            width: 52,
                            height: 52,
                            borderRadius: '50%',
                            background: confirmModal.type === 'danger' ? '#fef2f2' : '#fffbeb',
                            color: confirmModal.type === 'danger' ? '#dc2626' : '#d97706',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 1rem auto',
                            border: confirmModal.type === 'danger' ? '4px solid #fee2e2' : '4px solid #fef3c7'
                        }}>
                            {confirmModal.type === 'danger' ? <Trash2 size={24} /> : <AlertTriangle size={24} />}
                        </div>

                        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.2rem', fontWeight: 600, color: '#0f172a' }}>
                            {confirmModal.title}
                        </h3>

                        <p style={{ margin: '0 0 1.5rem 0', fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>
                            {confirmModal.message}
                        </p>

                        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                            <button
                                type="button"
                                disabled={confirmModal.loading}
                                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                                className={styles.cancelBtn}
                                style={{ flex: 1, padding: '9px 14px', fontSize: '13px', fontWeight: 500 }}
                            >
                                {confirmModal.cancelText || 'Cancel'}
                            </button>
                            <button
                                type="button"
                                disabled={confirmModal.loading}
                                onClick={confirmModal.onConfirm}
                                style={{
                                    flex: 1,
                                    padding: '9px 14px',
                                    background: confirmModal.type === 'danger' ? '#dc2626' : '#d97706',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontWeight: 550,
                                    fontSize: '13px',
                                    cursor: confirmModal.loading ? 'not-allowed' : 'pointer',
                                    opacity: confirmModal.loading ? 0.7 : 1,
                                    boxShadow: confirmModal.type === 'danger'
                                        ? '0 4px 12px rgba(220, 38, 38, 0.3)'
                                        : '0 4px 12px rgba(217, 119, 6, 0.3)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6
                                }}
                            >
                                {confirmModal.loading ? 'Processing...' : confirmModal.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default SuperAdminDashboard;
