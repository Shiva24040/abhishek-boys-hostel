'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BedDouble,
  Users,
  CreditCard,
  Building,
  AlertTriangle,
  CheckCircle2,
  Send,
  PlusCircle,
  ArrowRight,
  UtensilsCrossed,
  Megaphone,
  Check,
  X,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Phone,
  Copy,
  BarChart3,
  Plus,
  Minus,
  Edit,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import AdminStudentEditModal from '@/components/admin/AdminStudentEditModal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { DEFAULT_SHARING_OPTIONS, HOSTEL_INFO, SharingOption } from '@/lib/hostelConfig';
import {
  getDemoList,
  getStoredSharingOptions,
  saveDemoList,
  saveStoredSharingOptions,
} from '@/lib/hostelStore';

function buildFallbackStats() {
  const now = new Date();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const currentMonth = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  return {
    totalRooms: 10,
    totalBeds: 28,
    occupiedBeds: 19,
    availableBeds: 9,
    occupancyRate: 68,
    totalStudents: 13,
    activeStudents: 12,
    noticeStudents: 1,
    leftStudents: 0,
    currentMonth,
    hostelName: HOSTEL_INFO.name,
    defaultMonthlyFee: 5500,
    fees: {
      expected: 71500,
      collected: 52000,
      pending: 19500,
      paidCount: 9,
      pendingCount: 3,
      overdueCount: 1,
    },
    pendingStudents: [
      {
        id: 'demo-p1',
        studentRecordId: 'demo-s1',
        studentId: 'ABH-2026-002',
        studentName: 'Sai Teja',
        roomNumber: '101',
        bedNumber: 'Bed 2',
        amount: 5500,
        amountPaid: 0,
        balance: 5500,
        status: 'PENDING',
        dueDate: new Date().toISOString(),
        phone: '+91 98223 45678',
      },
      {
        id: 'demo-p2',
        studentRecordId: 'demo-s2',
        studentId: 'ABH-2026-004',
        studentName: 'Arjun Reddy',
        roomNumber: '102',
        bedNumber: 'Bed 1',
        amount: 5500,
        amountPaid: 0,
        balance: 5500,
        status: 'OVERDUE',
        dueDate: new Date().toISOString(),
        phone: '+91 98445 67890',
      },
    ],
    floorBreakdown: [
      { floor: 1, totalBeds: 9, occupiedBeds: 7, roomsCount: 4 },
      { floor: 2, totalBeds: 8, occupiedBeds: 6, roomsCount: 4 },
      { floor: 3, totalBeds: 5, occupiedBeds: 3, roomsCount: 2 },
    ],
    recentStudents: [
      {
        id: 'demo-s1',
        fullName: 'Ravi Kumar',
        collegeName: 'TRR College of Technology',
        room: { roomNumber: '101' },
        bed: { bedNumber: 'Bed 1' },
        joiningDate: new Date().toISOString(),
        status: 'ACTIVE',
      },
      {
        id: 'demo-s2',
        fullName: 'Sai Teja',
        collegeName: 'TRR College of Technology',
        room: { roomNumber: '101' },
        bed: { bedNumber: 'Bed 2' },
        joiningDate: new Date().toISOString(),
        status: 'ACTIVE',
      },
    ],
    recentPayments: [],
    recentComplaints: [
      {
        id: 'demo-c1',
        title: 'Ceiling fan making vibrating sound',
        description: 'Fan in Room 101 rattles at high speed.',
        roomNumber: '101',
        studentName: 'Ravi Kumar',
        status: 'OPEN',
        priority: 'MEDIUM',
        createdAt: new Date().toISOString(),
      },
    ],
    recentAnnouncements: [],
    todayVisitors: [],
    todayMenu: null,
    monthlyStats: [
      { month: 'Sep 26', collected: 58000, pending: 4000 },
      { month: 'Oct 26', collected: 62000, pending: 6500 },
      { month: 'Nov 26', collected: 52000, pending: 19500 },
    ],
  };
}

export default function AdminDashboardView() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [userName, setUserName] = useState('Warden');
  const [paymentSetting, setPaymentSetting] = useState<any>(null);
  const [hostelNotices, setHostelNotices] = useState<any[]>([]);
  const [pendingReceipts, setPendingReceipts] = useState<any[]>([]);
  const [roomsList, setRoomsList] = useState<any[]>([]);
  const [sharingOptions, setSharingOptions] = useState<SharingOption[]>(DEFAULT_SHARING_OPTIONS);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [reminderModal, setReminderModal] = useState<{ isOpen: boolean; data: any | null }>({
    isOpen: false,
    data: null,
  });
  const [quickPayModal, setQuickPayModal] = useState<{ isOpen: boolean; payment: any | null }>({
    isOpen: false,
    payment: null,
  });
  const [editStudentModal, setEditStudentModal] = useState<{ isOpen: boolean; student: any | null }>({
    isOpen: false,
    student: null,
  });
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    description: '',
    category: 'GENERAL',
    priority: 'IMPORTANT' as 'NORMAL' | 'IMPORTANT' | 'URGENT',
  });
  const [submittingNotice, setSubmittingNotice] = useState(false);

  const [copiedReminder, setCopiedReminder] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [quickPayError, setQuickPayError] = useState('');
  const [paymentForm, setPaymentForm] = useState({
    amountPaid: '',
    paymentMethod: 'UPI',
    transactionId: '',
    remarks: 'Fee payment received',
  });

  useEffect(() => {
    setSharingOptions(getStoredSharingOptions());
    fetchDashboardData();
  }, []);

  const syncSharingFromRooms = (rooms: any[]) => {
    if (!Array.isArray(rooms) || rooms.length === 0) return;
    const tierCounts: Record<'1-sharing' | '2-sharing' | '3-sharing', { total: number; available: number }> = {
      '1-sharing': { total: 0, available: 0 },
      '2-sharing': { total: 0, available: 0 },
      '3-sharing': { total: 0, available: 0 },
    };

    rooms.forEach((r) => {
      const t = (r.roomType || '').toLowerCase();
      let tier: '1-sharing' | '2-sharing' | '3-sharing' = '3-sharing';
      if (t.includes('1-sharing') || t.includes('single') || r.totalBeds === 1) tier = '1-sharing';
      else if (t.includes('2-sharing') || t.includes('double') || r.totalBeds === 2) tier = '2-sharing';
      const beds = r.beds || [];
      const total = beds.length || r.totalBeds || 0;
      const avail = beds.length > 0 ? beds.filter((b: any) => !b.isOccupied).length : r.availableCount || 0;
      tierCounts[tier].total += total;
      tierCounts[tier].available += avail;
    });

    const updated = getStoredSharingOptions().map((opt) => {
      const c = tierCounts[opt.id];
      if (c.total === 0) return opt;
      return {
        ...opt,
        totalBeds: c.total,
        availableBeds: c.available,
        status: (c.available > 0 ? 'AVAILABLE' : 'FULL') as 'AVAILABLE' | 'FULL',
      };
    });
    setSharingOptions(updated);
    saveStoredSharingOptions(updated);
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [statsRes, userRes, paymentRes, noticesRes, receiptsRes, roomsRes] = await Promise.all([
        fetch('/api/dashboard/stats').catch(() => null),
        fetch('/api/auth/me').catch(() => null),
        fetch('/api/payment-settings').catch(() => null),
        fetch('/api/notices').catch(() => null),
        fetch('/api/receipts?status=PENDING').catch(() => null),
        fetch('/api/rooms').catch(() => null),
      ]);

      const statsData = statsRes ? await statsRes.json().catch(() => null) : null;
      const userData = userRes ? await userRes.json().catch(() => null) : null;

      if (statsData?.success && statsData.stats) {
        setStats(statsData.stats);
      } else {
        setStats(buildFallbackStats());
      }

      if (userData?.success && userData.user) {
        setUserName(userData.user.name);
      }

      if (paymentRes) {
        const pData = await paymentRes.json().catch(() => null);
        if (pData?.success && pData.paymentSetting) {
          setPaymentSetting(pData.paymentSetting);
        }
      }

      const localNotices = getDemoList<any>('notices', []);
      if (noticesRes) {
        const nData = await noticesRes.json().catch(() => null);
        if (nData?.success && Array.isArray(nData.notices)) {
          setHostelNotices([...localNotices, ...nData.notices]);
        } else {
          setHostelNotices(localNotices);
        }
      }

      const localReceipts = getDemoList<any>('receipts', []).filter((r: any) => r.status === 'PENDING');
      if (receiptsRes) {
        const rData = await receiptsRes.json().catch(() => null);
        if (rData?.success && Array.isArray(rData.receipts)) {
          setPendingReceipts([...localReceipts, ...rData.receipts]);
        } else {
          setPendingReceipts(localReceipts);
        }
      }

      if (roomsRes) {
        const rmData = await roomsRes.json().catch(() => null);
        if (rmData?.success && Array.isArray(rmData.rooms)) {
          setRoomsList(rmData.rooms);
          syncSharingFromRooms(rmData.rooms);
        }
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setStats(buildFallbackStats());
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustSharingBeds = (tierId: '1-sharing' | '2-sharing' | '3-sharing', delta: number) => {
    const next = sharingOptions.map((opt) => {
      if (opt.id !== tierId) return opt;
      const nextAvail = Math.max(0, Math.min(opt.totalBeds, opt.availableBeds + delta));
      return {
        ...opt,
        availableBeds: nextAvail,
        status: (nextAvail > 0 ? 'AVAILABLE' : 'FULL') as 'AVAILABLE' | 'FULL',
      };
    });
    setSharingOptions(next);
    saveStoredSharingOptions(next);
    setActionFeedback({
      type: 'success',
      text: 'Updated room sharing availability — synced with Public Landing Page!',
    });
  };

  const handleToggleSharingFull = (tierId: '1-sharing' | '2-sharing' | '3-sharing') => {
    const next = sharingOptions.map((opt) => {
      if (opt.id !== tierId) return opt;
      const isCurrentlyFull = opt.availableBeds === 0 || opt.status === 'FULL';
      const nextAvail = isCurrentlyFull ? Math.max(1, opt.availableBeds || 1) : 0;
      return {
        ...opt,
        availableBeds: nextAvail,
        status: (nextAvail > 0 ? 'AVAILABLE' : 'FULL') as 'AVAILABLE' | 'FULL',
      };
    });
    setSharingOptions(next);
    saveStoredSharingOptions(next);
    setActionFeedback({
      type: 'success',
      text: 'Room availability status updated on Public Landing Page.',
    });
  };

  const handleToggleBed = async (bedId: string, currentOccupied: boolean) => {
    try {
      const res = await fetch('/api/beds/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bedId, isOccupied: !currentOccupied }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionFeedback({ type: 'success', text: data.message });
        await fetchDashboardData();
      } else {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to toggle bed' });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error toggling bed' });
    }
  };

  const handleReviewReceipt = async (receiptId: string, action: 'APPROVE' | 'REJECT') => {
    if (receiptId.startsWith('local-')) {
      const allLocal = getDemoList<any>('receipts', []).map((r: any) =>
        r.id === receiptId
          ? { ...r, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', adminNotes: `Marked ${action} by Admin` }
          : r
      );
      saveDemoList('receipts', allLocal);
      setPendingReceipts((prev) => prev.filter((r) => r.id !== receiptId));
      setActionFeedback({
        type: 'success',
        text: `UPI Payment ${action === 'APPROVE' ? 'approved' : 'rejected'}!`,
      });
      return;
    }

    try {
      const res = await fetch('/api/receipts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiptId,
          action,
          adminNotes: action === 'APPROVE' ? 'UPI transaction verified by Warden' : 'UTR could not be verified',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionFeedback({ type: 'success', text: data.message });
        fetchDashboardData();
      } else {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to review receipt' });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error reviewing receipt' });
    }
  };

  const handleResolveComplaint = async (complaintId: string) => {
    try {
      const res = await fetch('/api/complaints', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: complaintId,
          status: 'RESOLVED',
          resolutionNotes: 'Resolved by Hostel Warden',
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setActionFeedback({ type: 'success', text: 'Complaint marked as Resolved.' });
        fetchDashboardData();
      } else {
        setStats((prev: any) =>
          prev
            ? {
                ...prev,
                recentComplaints: prev.recentComplaints.map((c: any) =>
                  c.id === complaintId ? { ...c, status: 'RESOLVED' } : c
                ),
              }
            : prev
        );
        setActionFeedback({ type: 'success', text: 'Complaint marked as Resolved.' });
      }
    } catch {
      setStats((prev: any) =>
        prev
          ? {
              ...prev,
              recentComplaints: prev.recentComplaints.map((c: any) =>
                c.id === complaintId ? { ...c, status: 'RESOLVED' } : c
              ),
            }
          : prev
      );
      setActionFeedback({ type: 'success', text: 'Complaint marked as Resolved.' });
    }
  };

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNotice(true);
    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...noticeForm,
          isActive: true,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setNoticeModalOpen(false);
        setNoticeForm({ title: '', description: '', category: 'GENERAL', priority: 'IMPORTANT' });
        setActionFeedback({ type: 'success', text: 'Hostel notice published to all students!' });
        fetchDashboardData();
      } else {
        const localNotice = {
          id: `local-notice-${Date.now()}`,
          ...noticeForm,
          isActive: true,
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        saveDemoList('notices', [localNotice, ...getDemoList<any>('notices', [])]);
        setHostelNotices((prev) => [localNotice, ...prev]);
        setNoticeModalOpen(false);
        setNoticeForm({ title: '', description: '', category: 'GENERAL', priority: 'IMPORTANT' });
        setActionFeedback({ type: 'success', text: 'Notice posted!' });
      }
    } catch {
      const localNotice = {
        id: `local-notice-${Date.now()}`,
        ...noticeForm,
        isActive: true,
        publishedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      saveDemoList('notices', [localNotice, ...getDemoList<any>('notices', [])]);
      setHostelNotices((prev) => [localNotice, ...prev]);
      setNoticeModalOpen(false);
      setNoticeForm({ title: '', description: '', category: 'GENERAL', priority: 'IMPORTANT' });
      setActionFeedback({ type: 'success', text: 'Notice posted locally!' });
    } finally {
      setSubmittingNotice(false);
    }
  };

  const handleSendReminder = async (student: any) => {
    try {
      const res = await fetch('/api/payments/remind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: student.id, channel: 'WHATSAPP' }),
      });
      const data = await res.json();
      if (data.success) {
        setReminderModal({ isOpen: true, data: data.reminder });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openQuickPay = (studentPayment: any) => {
    setQuickPayError('');
    setPaymentForm({
      amountPaid: String(studentPayment.balance ?? studentPayment.amount),
      paymentMethod: 'UPI',
      transactionId: `UPI${Date.now().toString().slice(-8)}`,
      remarks: 'Fee received on time',
    });
    setQuickPayModal({ isOpen: true, payment: studentPayment });
  };

  const submitQuickPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPayModal.payment) return;
    setSubmittingPayment(true);
    setQuickPayError('');
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: quickPayModal.payment.id,
          amountPaid: parseFloat(paymentForm.amountPaid),
          paymentMethod: paymentForm.paymentMethod,
          transactionId: paymentForm.transactionId,
          remarks: paymentForm.remarks,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setQuickPayModal({ isOpen: false, payment: null });
        fetchDashboardData();
      } else {
        setQuickPayError(data.error || 'Failed to record payment');
      }
    } catch (err) {
      console.error(err);
      setQuickPayError('Network error while recording payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedReminder(true);
    setTimeout(() => setCopiedReminder(false), 2500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold glass-muted">Loading Abhishek Boys Hostel Admin Portal...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center space-y-3">
        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
        <p className="text-sm font-bold glass-text">{errorMsg || 'Unable to load dashboard stats'}</p>
        <button onClick={fetchDashboardData} className="glass-btn-primary px-4 py-2 rounded-xl text-xs font-bold">
          Retry
        </button>
      </div>
    );
  }

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const collectionPct =
    stats.fees.expected > 0
      ? Math.min(100, Math.round((stats.fees.collected / stats.fees.expected) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {actionFeedback && (
        <div
          className={`rounded-2xl p-3.5 flex items-center justify-between text-xs font-bold ${
            actionFeedback.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button type="button" onClick={() => setActionFeedback(null)} className="px-2 py-0.5">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Welcome Glassius Hero Banner */}
      <div className="glass-hero p-6 sm:p-8 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-cyan-200 text-xs font-semibold mb-2 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>{stats.hostelName || HOSTEL_INFO.name} • Meerpet X Road, Hyderabad</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {getTimeGreeting()}, {userName.split(' ')[0]} 👋
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/85 mt-1 max-w-xl">
            Warden command center for room sharing availability, {stats.currentMonth} UPI fee approvals, notices, and maintenance tickets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setNoticeModalOpen(true)}
            className="glass-btn-emerald flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
          >
            <Megaphone className="w-4 h-4" />
            <span>Post Notice</span>
          </button>
          <Link
            href="/students"
            className="glass-btn-primary flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register Student</span>
          </Link>
          <Link
            href="/rooms"
            className="flex items-center space-x-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white rounded-2xl text-xs font-bold transition backdrop-blur-md"
          >
            <Building className="w-4 h-4" />
            <span>Manage Rooms</span>
          </Link>
          <Link
            href="/settings?tab=users"
            className="flex items-center space-x-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white rounded-2xl text-xs font-bold transition backdrop-blur-md"
          >
            <Users className="w-4 h-4" />
            <span>Users &amp; Wardens</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card-hover p-5 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold glass-muted uppercase tracking-wider">Total Rooms</span>
            <div className="p-2.5 glass-tint-blue rounded-2xl">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black glass-text">{stats.totalRooms}</div>
            <div className="text-xs glass-muted mt-1">
              Across {stats.floorBreakdown?.length || 3} Floors
            </div>
          </div>
        </div>

        <div className="glass-card-hover p-5 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold glass-muted uppercase tracking-wider">Bed Capacity</span>
            <div className="p-2.5 glass-tint-indigo rounded-2xl">
              <BedDouble className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black glass-text">{stats.totalBeds}</span>
              <span className="text-[11px] font-bold glass-tint-indigo px-2 py-0.5 rounded-full">
                {stats.occupancyRate}% Occupied
              </span>
            </div>
            <div className="text-xs glass-muted mt-1">
              <span className="font-bold glass-text">{stats.occupiedBeds}</span> occupied •{' '}
              <span className="font-bold text-emerald-400">{stats.availableBeds}</span> available
            </div>
          </div>
        </div>

        <div className="glass-card-hover p-5 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold glass-muted uppercase tracking-wider">Residents</span>
            <div className="p-2.5 glass-tint-emerald rounded-2xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black glass-text">{stats.totalStudents}</div>
            <div className="text-xs glass-muted mt-1">
              {stats.activeStudents} active • {stats.noticeStudents} on notice
            </div>
          </div>
        </div>

        <div className="glass-card-hover p-5 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold glass-muted uppercase tracking-wider">Fee Collections</span>
            <div className="p-2.5 glass-tint-emerald rounded-2xl">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400">
              {formatCurrency(stats.fees.collected)}
            </div>
            <div className="text-xs glass-muted mt-1">
              Expected: {formatCurrency(stats.fees.expected)} ({stats.fees.paidCount} paid)
            </div>
          </div>
        </div>
      </div>

      {/* Live Sharing Availability Manager (Syncs with Public Landing Page) */}
      <div className="glass-card p-6 rounded-3xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold glass-text flex items-center space-x-2">
              <BedDouble className="w-5 h-5 text-cyan-400" />
              <span>Manage Rooms & Beds Availability (Live on Public Site)</span>
            </h2>
            <p className="text-xs glass-muted">
              Update vacant bed counts or toggle Available / Full status — updates reflect immediately on the public landing page.
            </p>
          </div>
          <Link href="/rooms" className="text-xs font-bold text-blue-400 hover:underline">
            Full Bed Map →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sharingOptions.map((opt) => {
            const isFull = opt.availableBeds === 0 || opt.status === 'FULL';
            return (
              <div key={opt.id} className="glass-inset rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black glass-text">{opt.title}</p>
                    <p className="text-[11px] glass-muted">₹{opt.monthlyRent.toLocaleString('en-IN')}/mo</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleSharingFull(opt.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-black transition ${
                      isFull ? 'glass-tint-rose' : 'glass-tint-emerald'
                    }`}
                    title="Click to toggle Available / Full"
                  >
                    {isFull ? 'FULL (Click to Open)' : 'AVAILABLE'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t glass-divider">
                  <span className="text-xs glass-subtext">
                    Vacant: <strong className="glass-text">{opt.availableBeds}</strong> / {opt.totalBeds}
                  </span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjustSharingBeds(opt.id, -1)}
                      className="p-1.5 glass-pill rounded-lg hover:text-rose-400"
                      title="Decrease available beds"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustSharingBeds(opt.id, 1)}
                      className="p-1.5 glass-pill rounded-lg hover:text-emerald-400"
                      title="Increase available beds"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {roomsList.length > 0 && (
          <div className="pt-2 border-t glass-divider">
            <p className="text-[11px] font-bold uppercase tracking-wider glass-muted mb-2.5">
              Quick Room Bed Toggles (Click any bed to toggle Available / Occupied)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {roomsList.slice(0, 10).map((room) => (
                <div key={room.id} className="glass-inset rounded-xl p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="glass-text">Rm {room.roomNumber}</span>
                    <span className="text-[10px] glass-muted">{room.roomType}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(room.beds || []).map((bed: any) => (
                      <button
                        key={bed.id}
                        type="button"
                        onClick={() => handleToggleBed(bed.id, bed.isOccupied)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                          bed.isOccupied ? 'glass-tint-rose' : 'glass-tint-emerald'
                        }`}
                        title={
                          bed.student
                            ? `${bed.bedNumber}: ${bed.student.fullName} (Click to release)`
                            : `${bed.bedNumber}: Click to toggle`
                        }
                      >
                        {bed.bedNumber.replace('Bed ', 'B')} {bed.isOccupied ? '• Full' : '• Open'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pending UPI Receipt Verifications Queue */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-5 border-b glass-divider glass-inset flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold glass-text">
              UPI Fee Payment Verification Queue ({pendingReceipts.length})
            </h2>
            <p className="text-xs glass-muted">
              Approve student-submitted UTR / Transaction IDs to mark their monthly fee as Paid.
            </p>
          </div>
          <Link href="/receipts" className="text-xs font-bold text-blue-400 hover:underline">
            All Receipts →
          </Link>
        </div>

        {pendingReceipts.length === 0 ? (
          <div className="p-6 text-center text-xs glass-muted">
            No pending UPI payment verifications right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Month</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">UTR / Txn ID</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingReceipts.map((r: any) => (
                  <tr key={r.id} className="glass-table-row">
                    <td className="px-5 py-3 font-bold glass-text">
                      {r.studentName || 'Student'}
                      <span className="block text-[10px] glass-muted font-normal">
                        {r.roomNumber ? `Room ${r.roomNumber}` : r.paymentMethod}
                      </span>
                    </td>
                    <td className="px-5 py-3 glass-subtext">{r.month}</td>
                    <td className="px-5 py-3 font-bold text-emerald-400">{formatCurrency(r.amount)}</td>
                    <td className="px-5 py-3 font-mono glass-text">{r.transactionId}</td>
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleReviewReceipt(r.id, 'APPROVE')}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 glass-btn-emerald rounded-xl font-bold text-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewReceipt(r.id, 'REJECT')}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 glass-btn-rose rounded-xl font-bold text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row 2: Occupancy, Fee Progress, Mess Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold glass-text">Occupancy Overview</h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full glass-tint-blue">
                {stats.occupancyRate}% Full
              </span>
            </div>

            <div className="space-y-3">
              <div className="h-4 w-full glass-inset rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, stats.occupancyRate)}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 glass-inset rounded-2xl">
                  <div className="text-xs glass-muted font-medium">Occupied Beds</div>
                  <div className="text-xl font-bold glass-text mt-0.5">
                    {stats.occupiedBeds}{' '}
                    <span className="text-xs font-normal glass-muted">/ {stats.totalBeds}</span>
                  </div>
                </div>
                <div className="p-3 glass-tint-emerald rounded-2xl">
                  <div className="text-xs font-medium opacity-90">Available Beds</div>
                  <div className="text-xl font-bold mt-0.5">
                    {stats.availableBeds} <span className="text-xs font-normal opacity-80">vacant</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="text-xs font-bold glass-muted uppercase tracking-wider">Floor Breakdown</div>
              {(stats.floorBreakdown || []).map((f: any) => {
                const floorRate = f.totalBeds > 0 ? Math.round((f.occupiedBeds / f.totalBeds) * 100) : 0;
                return (
                  <div key={f.floor} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium glass-subtext">
                      <span>Floor {f.floor} ({f.roomsCount} Rooms)</span>
                      <span>{f.occupiedBeds} / {f.totalBeds} Beds ({floorRate}%)</span>
                    </div>
                    <div className="h-2 w-full glass-inset rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"
                        style={{ width: `${floorRate}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Link
            href="/rooms"
            className="mt-6 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-bold glass-tint-blue rounded-2xl hover:opacity-90 transition"
          >
            <span>View Interactive Bed Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Fee Collection Summary */}
        <div className="glass-card p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold glass-text">Fee Collection</h2>
                <p className="text-xs glass-muted">{stats.currentMonth}</p>
              </div>
              <Badge status={stats.fees.pending === 0 ? 'PAID' : 'PENDING'} />
            </div>

            <div className="space-y-4">
              <div className="p-4 glass-inset rounded-2xl space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="glass-muted">Expected Total:</span>
                  <span className="font-bold glass-text">{formatCurrency(stats.fees.expected)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="glass-muted">Collected So Far:</span>
                  <span className="font-bold text-emerald-400">{formatCurrency(stats.fees.collected)}</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t glass-divider pt-2 font-bold">
                  <span className="text-rose-400">Pending Dues:</span>
                  <span className="text-rose-400">{formatCurrency(stats.fees.pending)}</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs glass-muted mb-1">
                  <span>Collection Progress</span>
                  <span className="font-bold glass-text">{collectionPct}%</span>
                </div>
                <div className="h-3 w-full glass-inset rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
                    style={{ width: `${collectionPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center text-xs pt-1">
                <div className="p-2.5 glass-tint-emerald rounded-2xl">
                  <div className="font-black text-lg">{stats.fees.paidCount}</div>
                  <div className="text-[11px] opacity-85">Students Paid</div>
                </div>
                <div className="p-2.5 glass-tint-rose rounded-2xl">
                  <div className="font-black text-lg">
                    {stats.fees.pendingCount + stats.fees.overdueCount}
                  </div>
                  <div className="text-[11px] opacity-85">Pending / Overdue</div>
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/fees"
            className="mt-6 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-bold glass-tint-emerald rounded-2xl hover:opacity-90 transition"
          >
            <span>Manage All Payments</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mess Preview Card */}
        <div className="glass-card p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 glass-tint-orange rounded-xl">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold glass-text">Today&apos;s Mess Menu</h2>
                  <p className="text-xs glass-muted">{stats.todayMenu?.dayOfWeek || 'Homely Telugu Food'}</p>
                </div>
              </div>
            </div>

            {stats.todayMenu ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 glass-inset rounded-2xl">
                  <span className="font-bold glass-text block text-[11px]">Breakfast:</span>
                  <span className="glass-subtext line-clamp-1">{stats.todayMenu.breakfast}</span>
                </div>
                <div className="p-2.5 glass-inset rounded-2xl">
                  <span className="font-bold glass-text block text-[11px]">Lunch:</span>
                  <span className="glass-subtext line-clamp-1">{stats.todayMenu.lunch}</span>
                </div>
                <div className="p-2.5 glass-inset rounded-2xl">
                  <span className="font-bold glass-text block text-[11px]">Evening Snacks:</span>
                  <span className="glass-subtext line-clamp-1">{stats.todayMenu.snacks}</span>
                </div>
                <div className="p-2.5 glass-inset rounded-2xl">
                  <span className="font-bold glass-text block text-[11px]">Dinner:</span>
                  <span className="glass-subtext line-clamp-1">{stats.todayMenu.dinner}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs glass-muted">Homely Telugu Menu active across Monday–Sunday.</p>
            )}
          </div>

          <Link
            href="/mess"
            className="mt-6 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-bold glass-tint-orange rounded-2xl hover:opacity-90 transition"
          >
            <span>Edit Weekly Mess Menu</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Monthly Statistics Chart */}
      {stats.monthlyStats && stats.monthlyStats.length > 0 && (
        <div className="glass-card p-6 rounded-3xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 glass-tint-indigo rounded-xl">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold glass-text">Monthly Fee Collection Statistics</h2>
                <p className="text-xs glass-muted">Collected vs Pending dues across recent billing cycles</p>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyStats} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="collected" name="Collected (₹)" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending (₹)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Row: Fee Payment Settings & Hostel Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-hero p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2.5 bg-white/15 text-cyan-200 rounded-2xl border border-white/20">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Fee Payment Settings</h2>
                  <p className="text-xs text-blue-100/75">Live student UPI collection details</p>
                </div>
              </div>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider border bg-emerald-500/20 text-emerald-200 border-emerald-400/40">
                ● Active
              </span>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-semibold text-blue-200/80 block">UPI ID (VPA)</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {paymentSetting?.upiId || HOSTEL_INFO.upiId}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(paymentSetting?.upiId || HOSTEL_INFO.upiId);
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-semibold text-blue-200/80 block">Phone / WhatsApp</span>
                    <span className="font-mono font-bold text-cyan-200">
                      {paymentSetting?.phoneNumber || HOSTEL_INFO.upiPhone}
                    </span>
                  </div>
                  <Phone className="w-3.5 h-3.5 text-blue-200" />
                </div>
              </div>

              <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold text-blue-200/80 block">Official PhonePe QR</span>
                  <span className="text-xs font-bold text-white block mt-0.5">
                    {HOSTEL_INFO.upiPayeeName} • {paymentSetting?.upiId || HOSTEL_INFO.upiId}
                  </span>
                </div>
                <div className="p-1 bg-white rounded-xl shrink-0">
                  <img
                    src={
                      paymentSetting?.qrCodeUrl &&
                      !paymentSetting.qrCodeUrl.includes('api.qrserver.com')
                        ? paymentSetting.qrCodeUrl
                        : HOSTEL_INFO.phonePeQrUrl
                    }
                    alt="PhonePe QR"
                    className="w-12 h-16 object-contain rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/settings?tab=payment"
            className="mt-5 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-bold text-white bg-white/20 hover:bg-white/30 border border-white/25 rounded-2xl transition backdrop-blur-md"
          >
            <span>Manage Fee Payment Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Hostel Notices Widget */}
        <div className="glass-card p-6 rounded-3xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="p-2.5 glass-tint-amber rounded-2xl">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold glass-text">Hostel Notices & Updates</h2>
                  <p className="text-xs glass-muted">Official bulletins broadcast to residents</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNoticeModalOpen(true)}
                className="glass-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Notice</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {hostelNotices.length === 0 ? (
                <div className="p-5 text-center glass-muted text-xs">
                  No notices posted yet. Click &quot;New Notice&quot; to publish an announcement.
                </div>
              ) : (
                hostelNotices.slice(0, 3).map((notice) => (
                  <div
                    key={notice.id}
                    className="p-3 glass-inset rounded-2xl flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 flex-wrap">
                        <span className="text-xs font-bold glass-text">{notice.title}</span>
                        <Badge status={notice.priority} size="sm" />
                      </div>
                      <p className="text-[11px] glass-muted line-clamp-1">{notice.description}</p>
                    </div>
                    <span className="text-[10px] glass-muted whitespace-nowrap">
                      {formatDate(notice.publishedAt || notice.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            href="/notices"
            className="mt-5 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-bold glass-tint-blue rounded-2xl hover:opacity-90 transition"
          >
            <span>Open Hostel Notices Manager</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Pending Fees Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b glass-divider glass-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold glass-text">Pending Fees — {stats.currentMonth}</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full glass-tint-rose font-bold">
                {stats.pendingStudents.length} Due
              </span>
            </div>
            <p className="text-xs glass-muted mt-0.5">
              Residents with unpaid or overdue hostel fee for {stats.currentMonth}.
            </p>
          </div>
          <Link
            href="/fees"
            className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center space-x-1"
          >
            <span>View All Records</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats.pendingStudents.length === 0 ? (
          <div className="p-8 text-center glass-muted text-sm flex flex-col items-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-2" />
            <p className="font-semibold glass-text">All fees are cleared for {stats.currentMonth}!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Resident</th>
                  <th className="px-6 py-3.5">Room & Bed</th>
                  <th className="px-6 py-3.5">Balance Due</th>
                  <th className="px-6 py-3.5">Due Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stats.pendingStudents.map((s: any) => (
                  <tr key={s.id} className="glass-table-row">
                    <td className="px-6 py-4">
                      <span className="font-bold glass-text">{s.studentName}</span>
                      <div className="text-[11px] glass-muted">
                        {s.studentId} • {s.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold glass-subtext">Room {s.roomNumber}</span>
                      <span className="glass-muted text-[11px] block">{s.bedNumber}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold glass-text">{formatCurrency(s.balance)}</div>
                    </td>
                    <td className="px-6 py-4 glass-subtext font-medium">{formatDate(s.dueDate)}</td>
                    <td className="px-6 py-4">
                      <Badge status={s.status} />
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleSendReminder(s)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 glass-tint-blue rounded-xl font-bold text-xs hover:opacity-90 transition"
                      >
                        <Send className="w-3 h-3" />
                        <span>Remind</span>
                      </button>
                      <button
                        onClick={() => openQuickPay(s)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 glass-btn-emerald rounded-xl font-bold text-xs"
                      >
                        <Check className="w-3 h-3" />
                        <span>Mark Paid</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Registrations & Complaints with One-Click Resolve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold glass-text">Recent Residents</h2>
            <Link href="/students" className="text-xs font-bold text-blue-400 hover:text-blue-300">
              View All
            </Link>
          </div>

          <div className="space-y-3">
            {stats.recentStudents.map((st: any) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 p-3.5 rounded-2xl glass-inset hover:border-blue-400/35 transition"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-full glass-tint-blue font-bold flex items-center justify-center text-sm overflow-hidden shrink-0 border border-white/20">
                    {st.profilePhoto ? (
                      <img src={st.profilePhoto} alt={st.fullName} className="w-full h-full object-cover" />
                    ) : (
                      st.fullName.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0">
                    {st.id && !String(st.id).startsWith('demo-') ? (
                      <Link
                        href={`/students/${st.id}`}
                        className="text-xs font-bold glass-text hover:text-cyan-300 transition truncate block"
                      >
                        {st.fullName}
                      </Link>
                    ) : (
                      <span className="text-xs font-bold glass-text truncate block">{st.fullName}</span>
                    )}
                    <div className="text-[11px] glass-muted truncate">
                      Room {st.room?.roomNumber || '—'} ({st.bed?.bedNumber || '—'}) • {st.collegeName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <Badge status={st.status} />
                  <button
                    type="button"
                    onClick={() => setEditStudentModal({ isOpen: true, student: st })}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-pill rounded-xl text-[11px] font-bold hover:text-cyan-300 transition"
                    title="Edit Student Profile & Photo"
                  >
                    <Edit className="w-3 h-3" />
                    <span>Edit / Photo</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold glass-text">Student Complaints</h2>
            <Link href="/complaints" className="text-xs font-bold text-blue-400 hover:text-blue-300">
              View All
            </Link>
          </div>

          <div className="space-y-3">
            {stats.recentComplaints.length === 0 ? (
              <p className="text-xs glass-muted text-center py-6">No complaints logged.</p>
            ) : (
              stats.recentComplaints.map((c: any) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl glass-inset hover:border-blue-400/35 transition flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 flex-wrap">
                      <span className="text-xs font-bold glass-text">{c.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full glass-pill font-semibold">
                        Room {c.roomNumber}
                      </span>
                    </div>
                    <p className="text-[11px] glass-subtext line-clamp-1">{c.description}</p>
                    <div className="text-[10px] glass-muted">
                      Reported by {c.studentName} on {formatDate(c.createdAt)}
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-end space-y-1.5">
                    <Badge status={c.status} />
                    {c.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => handleResolveComplaint(c.id)}
                        className="px-2.5 py-1 glass-btn-emerald rounded-lg text-[10px] font-bold"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Post Notice Modal */}
      <Modal
        isOpen={noticeModalOpen}
        onClose={() => setNoticeModalOpen(false)}
        title="Post Hostel Notice"
        subtitle="Broadcast announcement to all student dashboards"
      >
        <form onSubmit={handlePostNotice} className="space-y-4">
          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Notice Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Monthly Fee Due by 5th"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Category</label>
              <select
                value={noticeForm.category}
                onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
              >
                <option value="GENERAL">General</option>
                <option value="FEE_REMINDER">Fee Reminder</option>
                <option value="MESS">Mess / Food</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="RULES">Hostel Rules</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Priority</label>
              <select
                value={noticeForm.priority}
                onChange={(e) =>
                  setNoticeForm({ ...noticeForm, priority: e.target.value as any })
                }
                className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Description *</label>
            <textarea
              required
              rows={4}
              placeholder="Write the full announcement message for students..."
              value={noticeForm.description}
              onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
              className="w-full p-3 glass-input rounded-xl text-xs resize-none"
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setNoticeModalOpen(false)}
              className="px-4 py-2 glass-pill rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingNotice}
              className="px-5 py-2 glass-btn-primary rounded-xl text-xs font-bold disabled:opacity-50"
            >
              {submittingNotice ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reminder Preview Modal */}
      <Modal
        isOpen={reminderModal.isOpen}
        onClose={() => setReminderModal({ isOpen: false, data: null })}
        title="Fee Reminder Prepared"
        subtitle="Direct WhatsApp Web Link ready"
      >
        {reminderModal.data && (
          <div className="space-y-4">
            <textarea
              rows={7}
              readOnly
              value={reminderModal.data.messageText}
              className="w-full text-xs font-mono glass-input p-3 rounded-xl"
            />
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => copyToClipboard(reminderModal.data.messageText)}
                className="flex-1 py-2.5 px-4 glass-pill font-bold rounded-xl text-xs"
              >
                {copiedReminder ? '✓ Copied!' : 'Copy Text'}
              </button>
              <a
                href={reminderModal.data.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 glass-btn-emerald font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Open in WhatsApp</span>
                <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Student Profile & Photo Modal */}
      <AdminStudentEditModal
        isOpen={editStudentModal.isOpen}
        onClose={() => setEditStudentModal({ isOpen: false, student: null })}
        student={editStudentModal.student}
        onSaved={(updated, message) => {
          if (updated) {
            setStats((prev: any) =>
              prev
                ? {
                    ...prev,
                    recentStudents: (prev.recentStudents || []).map((rs: any) =>
                      rs.id === updated.id ? { ...rs, ...updated } : rs
                    ),
                  }
                : prev
            );
          }
          if (message) {
            setActionFeedback({ type: 'success', text: message });
          }
        }}
      />

      {/* Quick Pay Modal */}
      <Modal
        isOpen={quickPayModal.isOpen}
        onClose={() => setQuickPayModal({ isOpen: false, payment: null })}
        title="Record Fee Payment"
        subtitle={`Record fee collection for ${quickPayModal.payment?.studentName || ''}`}
      >
        {quickPayModal.payment && (
          <form onSubmit={submitQuickPay} className="space-y-4">
            {quickPayError && (
              <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{quickPayError}</div>
            )}
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Amount Received (₹)</label>
              <input
                type="number"
                required
                value={paymentForm.amountPaid}
                onChange={(e) => setPaymentForm({ ...paymentForm, amountPaid: e.target.value })}
                className="w-full px-3 py-2 text-sm glass-input rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Transaction / UTR ID</label>
              <input
                type="text"
                value={paymentForm.transactionId}
                onChange={(e) => setPaymentForm({ ...paymentForm, transactionId: e.target.value })}
                className="w-full px-3 py-2 text-sm glass-input rounded-xl font-mono"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickPayModal({ isOpen: false, payment: null })}
                className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="px-5 py-2 text-xs font-bold glass-btn-emerald rounded-xl disabled:opacity-50"
              >
                {submittingPayment ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
