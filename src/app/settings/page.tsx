'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Settings,
  Building2,
  QrCode,
  Users,
  Save,
  UserPlus,
  KeyRound,
  ShieldCheck,
  Power,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Upload,
  Search,
  Loader2,
  Phone,
  Mail,
  Trash2,
  CheckSquare,
  X,
} from 'lucide-react';
import Modal from '@/components/common/Modal';
import Badge from '@/components/common/Badge';
import { formatDate } from '@/lib/formatters';

interface HostelSettings {
  hostelName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  defaultMonthlyFee: number | string;
  feeDueDay: number | string;
  currency: string;
  upiId: string;
  bankAccount: string;
  rulesText: string;
}

interface PaymentSettings {
  upiId: string;
  phoneNumber: string;
  paymentName: string;
  qrCodeUrl: string;
  instructions: string;
  isActive: boolean;
}

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: string;
  isActive: boolean;
  isProtected?: boolean;
  authProvider: string | null;
  lastLogin: string | null;
  createdAt: string;
  student: {
    id: string;
    studentId: string;
    room: { roomNumber: string } | null;
    bed: { bedNumber: string } | null;
  } | null;
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'general' | 'payment' | 'users'>('general');

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [hostelForm, setHostelForm] = useState<HostelSettings>({
    hostelName: 'Abhishek Boys Hostel',
    tagline: 'Your Home Away From Home',
    address: '',
    phone: '+91 76589 18627',
    email: 'maheshholkunde@gmail.com',
    defaultMonthlyFee: 5500,
    feeDueDay: 5,
    currency: '₹',
    upiId: 'aice1@ibl',
    bankAccount: '',
    rulesText: '',
  });
  const [savingGeneral, setSavingGeneral] = useState(false);

  const [paymentForm, setPaymentForm] = useState<PaymentSettings>({
    upiId: 'aice1@ibl',
    phoneNumber: '7658918627',
    paymentName: 'Abhishek Boys Hostel',
    qrCodeUrl: '/images/phonepe-qr.jpg',
    instructions: '',
    isActive: true,
  });
  const [savingPayment, setSavingPayment] = useState(false);

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'ADMIN',
  });

  const [resetUser, setResetUser] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);

  const [deleteUserTarget, setDeleteUserTarget] = useState<ManagedUser | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const [deletingBulk, setDeletingBulk] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'general' || tabParam === 'payment' || tabParam === 'users') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchAllSettings();
  }, []);

  const fetchAllSettings = async () => {
    setLoading(true);
    try {
      const [settingsRes, paymentRes, usersRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/payment-settings'),
        fetch('/api/admin/users'),
      ]);

      const [settingsData, paymentData, usersData] = await Promise.all([
        settingsRes.json(),
        paymentRes.json(),
        usersRes.json(),
      ]);

      if (settingsRes.ok && settingsData.success && settingsData.settings) {
        setHostelForm({
          hostelName: settingsData.settings.hostelName || '',
          tagline: settingsData.settings.tagline || '',
          address: settingsData.settings.address || '',
          phone: settingsData.settings.phone || '',
          email: settingsData.settings.email || '',
          defaultMonthlyFee: settingsData.settings.defaultMonthlyFee ?? 5000,
          feeDueDay: settingsData.settings.feeDueDay ?? 5,
          currency: settingsData.settings.currency || '₹',
          upiId: settingsData.settings.upiId || '',
          bankAccount: settingsData.settings.bankAccount || '',
          rulesText: settingsData.settings.rulesText || '',
        });
      }

      if (paymentRes.ok && paymentData.success && paymentData.paymentSetting) {
        setPaymentForm({
          upiId: paymentData.paymentSetting.upiId || '',
          phoneNumber: paymentData.paymentSetting.phoneNumber || '',
          paymentName: paymentData.paymentSetting.paymentName || '',
          qrCodeUrl: paymentData.paymentSetting.qrCodeUrl || '',
          instructions: paymentData.paymentSetting.instructions || '',
          isActive: paymentData.paymentSetting.isActive !== false,
        });
      }

      if (usersRes.ok && usersData.success) {
        setUsers(usersData.users || []);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load some settings modules.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: 'general' | 'payment' | 'users') => {
    setActiveTab(tab);
    router.replace(`/settings?tab=${tab}`, { scroll: false });
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGeneral(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hostelForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedback({ type: 'success', text: data.message || 'Hostel profile settings saved.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to update general settings.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving settings.' });
    } finally {
      setSavingGeneral(false);
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayment(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/payment-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPaymentForm({
          upiId: data.paymentSetting.upiId,
          phoneNumber: data.paymentSetting.phoneNumber,
          paymentName: data.paymentSetting.paymentName,
          qrCodeUrl: data.paymentSetting.qrCodeUrl || '',
          instructions: data.paymentSetting.instructions || '',
          isActive: data.paymentSetting.isActive,
        });
        setFeedback({ type: 'success', text: 'UPI & QR payment gateway updated for all students.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to update payment settings.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating payment gateway.' });
    } finally {
      setSavingPayment(false);
    }
  };

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'QR image file must be under 2MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPaymentForm((prev) => ({ ...prev, qrCodeUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateUpiQr = () => {
    const upi = paymentForm.upiId.trim() || 'aice1@ibl';
    const pn = paymentForm.paymentName.trim() || 'Abhishek Boys Hostel';
    const qr = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
      `upi://pay?pa=${upi}&pn=${pn}&cu=INR`
    )}`;
    setPaymentForm((prev) => ({ ...prev, qrCodeUrl: qr }));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAdmin.name,
          email: newAdmin.email,
          phone: newAdmin.phone.trim() || undefined,
          password: newAdmin.password,
          role: newAdmin.role,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCreateUserOpen(false);
        setNewAdmin({ name: '', email: '', phone: '', password: '', role: 'ADMIN' });
        setFeedback({ type: 'success', text: data.message || 'User account created.' });
        await fetchAllSettings();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to create account.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while creating user.' });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUserStatus = async (userId: string) => {
    setTogglingUserId(userId);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action: 'toggle_status' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isActive: data.isActive } : u)));
        setFeedback({ type: 'success', text: data.message || 'Account status updated.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Unable to change user status.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating user status.' });
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: string) => {
    setTogglingUserId(userId);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action: 'change_role', role: nextRole }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: data.role } : u)));
        setFeedback({ type: 'success', text: data.message || 'User role updated.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Unable to update user role.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating role.' });
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    setResettingPassword(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: resetUser.id,
          action: 'reset_password',
          newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResetUser(null);
        setNewPassword('');
        setFeedback({ type: 'success', text: data.message || 'Password updated successfully.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to reset password.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while resetting password.' });
    } finally {
      setResettingPassword(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    setDeletingUser(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(deleteUserTarget.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers((prev) => prev.filter((u) => u.id !== deleteUserTarget.id));
        setSelectedUserIds((prev) => prev.filter((id) => id !== deleteUserTarget.id));
        setFeedback({
          type: 'success',
          text: data.message || `Removed ${deleteUserTarget.name}.`,
        });
        setDeleteUserTarget(null);
      } else {
        setFeedback({ type: 'error', text: data.error || 'Unable to remove user account.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while removing account.' });
    } finally {
      setDeletingUser(false);
    }
  };

  const handleBulkDeleteUsers = async () => {
    if (selectedUserIds.length === 0) return;
    setDeletingBulk(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds: selectedUserIds }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const deletedSet = new Set<string>(data.deletedIds || selectedUserIds);
        setUsers((prev) => prev.filter((u) => !deletedSet.has(u.id)));
        setSelectedUserIds([]);
        setSelectionMode(false);
        setBulkDeleteModalOpen(false);
        setFeedback({
          type: 'success',
          text: data.message || `Removed ${deletedSet.size} selected account(s).`,
        });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Unable to remove selected accounts.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while removing selected accounts.' });
    } finally {
      setDeletingBulk(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q) ||
          (u.student?.studentId || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, roleFilter, userSearch]);

  const selectableVisibleIds = useMemo(
    () => filteredUsers.filter((u) => !u.isProtected).map((u) => u.id),
    [filteredUsers]
  );

  const allVisibleSelected =
    selectableVisibleIds.length > 0 &&
    selectableVisibleIds.every((id) => selectedUserIds.includes(id));

  const toggleSelectionMode = () => {
    setSelectionMode((prev) => {
      if (prev) setSelectedUserIds([]);
      return !prev;
    });
  };

  const toggleSelectUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedUserIds((prev) => prev.filter((id) => !selectableVisibleIds.includes(id)));
    } else {
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...selectableVisibleIds])));
    }
  };

  const selectByRole = (targetRole: 'WARDEN' | 'STUDENT') => {
    const ids = users
      .filter((u) => !u.isProtected && u.role === targetRole)
      .map((u) => u.id);
    setSelectedUserIds(ids);
  };

  const selectedUsersList = useMemo(
    () => users.filter((u) => selectedUserIds.includes(u.id)),
    [users, selectedUserIds]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-indigo shadow-lg">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">System Settings & Access</h1>
            <p className="text-sm glass-muted mt-0.5">
              Configure hostel profile defaults, UPI QR billing, and staff/resident user accounts.
            </p>
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="glass-card rounded-2xl p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleTabChange('general')}
          className={`inline-flex items-center px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
            activeTab === 'general' ? 'glass-pill-active' : 'glass-pill'
          }`}
        >
          <Building2 className="w-4 h-4 mr-2" />
          Hostel Profile & Defaults
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('payment')}
          className={`inline-flex items-center px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
            activeTab === 'payment' ? 'glass-pill-active' : 'glass-pill'
          }`}
        >
          <QrCode className="w-4 h-4 mr-2" />
          UPI & QR Setup
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('users')}
          className={`inline-flex items-center px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
            activeTab === 'users' ? 'glass-pill-active' : 'glass-pill'
          }`}
        >
          <Users className="w-4 h-4 mr-2" />
          User Accounts
          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-white/20">
            {users.length}
          </span>
        </button>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-center justify-between border ${
            feedback.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <div className="flex items-center space-x-2.5 text-sm font-semibold">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold px-2 py-1">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card rounded-3xl h-80 animate-pulse" />
      ) : activeTab === 'general' ? (
        <form onSubmit={handleSaveGeneral} className="glass-card rounded-3xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Hostel Name *
              </label>
              <input
                required
                type="text"
                value={hostelForm.hostelName}
                onChange={(e) => setHostelForm({ ...hostelForm, hostelName: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Portal Tagline
              </label>
              <input
                type="text"
                value={hostelForm.tagline}
                onChange={(e) => setHostelForm({ ...hostelForm, tagline: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Helpline Phone
              </label>
              <input
                type="text"
                value={hostelForm.phone}
                onChange={(e) => setHostelForm({ ...hostelForm, phone: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Official Desk Email
              </label>
              <input
                type="email"
                value={hostelForm.email}
                onChange={(e) => setHostelForm({ ...hostelForm, email: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Hostel Address
              </label>
              <input
                type="text"
                value={hostelForm.address}
                onChange={(e) => setHostelForm({ ...hostelForm, address: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Default Monthly Rent (₹)
              </label>
              <input
                type="number"
                min="0"
                value={hostelForm.defaultMonthlyFee}
                onChange={(e) => setHostelForm({ ...hostelForm, defaultMonthlyFee: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Monthly Due Day (1–28)
              </label>
              <input
                type="number"
                min="1"
                max="28"
                value={hostelForm.feeDueDay}
                onChange={(e) => setHostelForm({ ...hostelForm, feeDueDay: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Primary UPI ID
              </label>
              <input
                type="text"
                value={hostelForm.upiId}
                onChange={(e) => setHostelForm({ ...hostelForm, upiId: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Bank Account Info
              </label>
              <input
                type="text"
                value={hostelForm.bankAccount}
                onChange={(e) => setHostelForm({ ...hostelForm, bankAccount: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Hostel Rules Charter (Synced with Rules & Student Portal)
              </label>
              <textarea
                rows={5}
                value={hostelForm.rulesText}
                onChange={(e) => setHostelForm({ ...hostelForm, rulesText: e.target.value })}
                className="glass-input w-full p-3.5 text-sm rounded-xl outline-none leading-relaxed"
              />
            </div>
          </div>

          <div className="pt-4 border-t glass-divider flex justify-end">
            <button
              type="submit"
              disabled={savingGeneral}
              className="glass-btn-primary inline-flex items-center px-6 py-2.5 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {savingGeneral ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving Settings...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Hostel Profile
                </>
              )}
            </button>
          </div>
        </form>
      ) : activeTab === 'payment' ? (
        <form onSubmit={handleSavePayment} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b glass-divider">
              <div>
                <h2 className="text-lg font-extrabold glass-text">UPI & Payment Gateway Setup</h2>
                <p className="text-xs glass-muted">Controls resident fee QR display and WhatsApp reminder UPI info</p>
              </div>
              <label className="inline-flex items-center space-x-2 cursor-pointer glass-inset px-3.5 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={paymentForm.isActive}
                  onChange={(e) => setPaymentForm({ ...paymentForm, isActive: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <span className="text-xs font-bold glass-text">
                  {paymentForm.isActive ? 'UPI Active' : 'UPI Paused'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                  Merchant / Beneficiary Name *
                </label>
                <input
                  required
                  type="text"
                  value={paymentForm.paymentName}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentName: e.target.value })}
                  className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                  UPI ID *
                </label>
                <input
                  required
                  type="text"
                  value={paymentForm.upiId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, upiId: e.target.value })}
                  className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                  UPI Phone / GPay / PhonePe *
                </label>
                <input
                  required
                  type="text"
                  value={paymentForm.phoneNumber}
                  onChange={(e) => setPaymentForm({ ...paymentForm, phoneNumber: e.target.value })}
                  className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                  QR Code Image URL or Custom Upload
                </label>
                <input
                  type="text"
                  placeholder="https://... or upload below"
                  value={paymentForm.qrCodeUrl}
                  onChange={(e) => setPaymentForm({ ...paymentForm, qrCodeUrl: e.target.value })}
                  className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Resident Payment Instructions
              </label>
              <textarea
                rows={3}
                value={paymentForm.instructions}
                onChange={(e) => setPaymentForm({ ...paymentForm, instructions: e.target.value })}
                className="glass-input w-full p-3.5 text-sm rounded-xl outline-none resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t glass-divider">
              <div className="flex flex-wrap items-center gap-2">
                <label className="glass-pill inline-flex items-center px-3.5 py-2 text-xs font-bold rounded-xl cursor-pointer">
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  Upload QR Image
                  <input type="file" accept="image/*" onChange={handleQrFileUpload} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={handleGenerateUpiQr}
                  className="glass-pill inline-flex items-center px-3.5 py-2 text-xs font-bold rounded-xl text-cyan-300"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Auto-Generate UPI QR
                </button>
              </div>

              <button
                type="submit"
                disabled={savingPayment}
                className="glass-btn-emerald inline-flex items-center px-6 py-2.5 text-sm font-bold rounded-xl disabled:opacity-50"
              >
                {savingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save UPI Gateway
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live QR Preview Card */}
          <div className="glass-card rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4">
            <span className="glass-tint-blue px-3 py-1 rounded-full text-xs font-bold">Student Portal Preview</span>
            {paymentForm.isActive ? (
              <>
                <div className="p-3 bg-white rounded-2xl shadow-lg">
                  {paymentForm.qrCodeUrl ? (
                    <img src={paymentForm.qrCodeUrl} alt="Hostel UPI QR" className="w-44 h-44 object-contain" />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-slate-400">
                      <QrCode className="w-16 h-16" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-extrabold glass-text text-base">{paymentForm.paymentName}</p>
                  <p className="font-mono text-xs text-cyan-400 mt-0.5">{paymentForm.upiId}</p>
                  <p className="text-xs glass-muted mt-1">GPay / PhonePe: {paymentForm.phoneNumber}</p>
                </div>
              </>
            ) : (
              <div className="glass-tint-amber rounded-2xl p-5 text-xs font-semibold">
                Online UPI payments are currently paused. Residents will see a message to pay at the Hostel Office desk.
              </div>
            )}
          </div>
        </form>
      ) : (
        /* User Accounts & Staff Access Tab */
        <div className="space-y-4">
          <div className="glass-card rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 glass-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search accounts by name, email, phone..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="glass-input w-full pl-10 pr-4 py-2 text-sm rounded-xl outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'ADMIN', 'WARDEN', 'STUDENT'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      roleFilter === r ? 'glass-pill-active' : 'glass-pill'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleSelectionMode}
                className={`inline-flex items-center justify-center px-4 py-2 text-sm font-bold rounded-xl shrink-0 transition-all ${
                  selectionMode
                    ? 'glass-tint-rose'
                    : 'glass-pill hover:bg-white/10'
                }`}
              >
                {selectionMode ? (
                  <>
                    <X className="w-4 h-4 mr-2" />
                    Cancel Select
                  </>
                ) : (
                  <>
                    <CheckSquare className="w-4 h-4 mr-2" />
                    Select
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCreateUserOpen(true)}
                className="glass-btn-primary inline-flex items-center justify-center px-4 py-2 text-sm font-bold rounded-xl shrink-0"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Create Staff / User Account
              </button>
            </div>
          </div>

          {selectionMode && (
            <div className="glass-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold glass-subtext">
                  Select Users / Wardens to Delete:
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAllVisible}
                  className="glass-pill px-3 py-1.5 rounded-xl font-bold"
                >
                  {allVisibleSelected ? 'Unselect All' : `Select All (${selectableVisibleIds.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => selectByRole('WARDEN')}
                  className="glass-pill px-3 py-1.5 rounded-xl font-bold text-cyan-300"
                >
                  Select Wardens
                </button>
                <button
                  type="button"
                  onClick={() => selectByRole('STUDENT')}
                  className="glass-pill px-3 py-1.5 rounded-xl font-bold text-emerald-300"
                >
                  Select Students
                </button>
                {selectedUserIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedUserIds([])}
                    className="glass-pill px-3 py-1.5 rounded-xl font-bold glass-muted"
                  >
                    Clear ({selectedUserIds.length})
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={selectedUserIds.length === 0}
                onClick={() => setBulkDeleteModalOpen(true)}
                className="glass-btn-rose inline-flex items-center px-4 py-2 text-xs font-bold rounded-xl disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Delete Selected ({selectedUserIds.length})
              </button>
            </div>
          )}

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                    {selectionMode && (
                      <th className="py-3.5 px-4 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all removable users and wardens"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          disabled={selectableVisibleIds.length === 0}
                          className="w-4 h-4 rounded border-white/25 accent-rose-500 cursor-pointer"
                        />
                      </th>
                    )}
                    <th className="py-3.5 px-5">User Account</th>
                    <th className="py-3.5 px-5">Role</th>
                    <th className="py-3.5 px-5">Linked Resident</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Last Login</th>
                    <th className="py-3.5 px-5 text-right">Security Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isChecked = selectionMode && selectedUserIds.includes(u.id);
                    return (
                    <tr
                      key={u.id}
                      className={`glass-table-row text-sm ${isChecked ? 'bg-rose-500/10' : ''}`}
                    >
                      {selectionMode && (
                        <td className="py-3.5 px-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${u.name}`}
                            disabled={Boolean(u.isProtected)}
                            checked={isChecked}
                            onChange={() => toggleSelectUser(u.id)}
                            className="w-4 h-4 rounded border-white/25 accent-rose-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title={
                              u.isProtected
                                ? 'Primary / active admin account cannot be removed'
                                : `Select ${u.name} (${u.role})`
                            }
                          />
                        </td>
                      )}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-full glass-tint-indigo flex items-center justify-center text-xs font-black overflow-hidden shrink-0">
                            {u.avatar ? (
                              <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-bold glass-text">{u.name}</p>
                            <div className="flex flex-wrap items-center gap-x-3 text-xs glass-muted">
                              <span className="inline-flex items-center">
                                <Mail className="w-3 h-3 mr-1" />
                                {u.email}
                              </span>
                              {u.phone && (
                                <span className="inline-flex items-center">
                                  <Phone className="w-3 h-3 mr-1" />
                                  {u.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center space-x-2">
                          <Badge variant={u.role === 'ADMIN' ? 'purple' : u.role === 'WARDEN' ? 'blue' : 'emerald'}>
                            {u.role}
                          </Badge>
                          <select
                            aria-label={`Change role for ${u.name}`}
                            value={u.role}
                            disabled={togglingUserId === u.id}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            className="glass-input px-2 py-1 text-[11px] font-bold rounded-lg outline-none"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="WARDEN">WARDEN</option>
                            <option value="STUDENT">STUDENT</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs glass-subtext">
                        {u.student ? (
                          <span>
                            <strong className="font-mono glass-text">{u.student.studentId}</strong>
                            {u.student.room ? ` • Room ${u.student.room.roomNumber}` : ''}
                          </span>
                        ) : (
                          <span className="glass-muted">Staff / Admin Account</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge variant={u.isActive ? 'emerald' : 'rose'}>
                          {u.isActive ? 'ACTIVE' : 'DISABLED'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-xs glass-muted">
                        {u.lastLogin ? formatDate(u.lastLogin) : 'Never'}
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setResetUser(u);
                            setNewPassword('');
                          }}
                          className="glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl"
                        >
                          <KeyRound className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                          Reset Password
                        </button>
                        <button
                          type="button"
                          disabled={togglingUserId === u.id}
                          onClick={() => handleToggleUserStatus(u.id)}
                          className={`glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl disabled:opacity-50 ${
                            u.isActive ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5 mr-1.5" />
                          {u.isActive ? 'Disable' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={togglingUserId === u.id || Boolean(u.isProtected)}
                          onClick={() => setDeleteUserTarget(u)}
                          className="glass-tint-rose inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed"
                          title={
                            u.isProtected
                              ? 'Primary / active admin account cannot be removed'
                              : `Remove ${u.role === 'WARDEN' ? 'Warden' : 'User'}`
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create Staff / User Modal */}
      <Modal
        isOpen={createUserOpen}
        onClose={() => setCreateUserOpen(false)}
        title="Create Staff or User Account"
        subtitle="Provision an Admin, Warden, or Student login credential"
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Full Name *
            </label>
            <input
              required
              type="text"
              value={newAdmin.name}
              onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Email Address *
            </label>
            <input
              required
              type="email"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Phone (Optional)
              </label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={newAdmin.phone}
                onChange={(e) => setNewAdmin({ ...newAdmin, phone: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Account Role *
              </label>
              <select
                value={newAdmin.role}
                onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                <option value="ADMIN">ADMIN (Full Control)</option>
                <option value="WARDEN">WARDEN (Operations)</option>
                <option value="STUDENT">STUDENT (Portal)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Initial Password (min 8 characters) *
            </label>
            <input
              required
              minLength={8}
              type="password"
              value={newAdmin.password}
              onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setCreateUserOpen(false)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingUser}
              className="glass-btn-primary inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {creatingUser ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Create Account
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={!!resetUser}
        onClose={() => setResetUser(null)}
        title={`Reset Password — ${resetUser?.name || ''}`}
        subtitle={resetUser?.email}
        maxWidth="sm"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              New Password (min 8 chars) *
            </label>
            <input
              required
              minLength={8}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>
          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setResetUser(null)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resettingPassword}
              className="glass-btn-primary inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {resettingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Remove User / Warden Confirmation Modal */}
      <Modal
        isOpen={!!deleteUserTarget}
        onClose={() => !deletingUser && setDeleteUserTarget(null)}
        title={`Remove ${deleteUserTarget?.role === 'WARDEN' ? 'Warden' : 'User'} Account`}
        subtitle={deleteUserTarget?.email}
        maxWidth="sm"
      >
        {deleteUserTarget && (
          <div className="space-y-4">
            <div className="p-4 glass-tint-rose rounded-2xl text-xs space-y-1.5">
              <p className="font-bold text-sm">Confirm Permanent Removal</p>
              <p>
                Account: <strong>{deleteUserTarget.name}</strong> ({deleteUserTarget.role})
              </p>
              <p>Email: {deleteUserTarget.email}</p>
              {deleteUserTarget.student && (
                <p className="pt-1 opacity-90">
                  Linked resident <strong>{deleteUserTarget.student.studentId}</strong> and any
                  assigned bed will also be released and removed.
                </p>
              )}
            </div>
            <div className="pt-2 border-t glass-divider flex justify-end space-x-3">
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteUserTarget(null)}
                className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingUser}
                onClick={handleDeleteUser}
                className="glass-btn-rose inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
              >
                {deletingUser ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Remove {deleteUserTarget.role === 'WARDEN' ? 'Warden' : 'User'}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Delete Selected Users / Wardens Modal */}
      <Modal
        isOpen={bulkDeleteModalOpen}
        onClose={() => !deletingBulk && setBulkDeleteModalOpen(false)}
        title={`Delete ${selectedUsersList.length} Selected Account${selectedUsersList.length === 1 ? '' : 's'}`}
        subtitle="Confirm permanent removal of selected users & wardens"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 glass-tint-rose rounded-2xl text-xs space-y-2">
            <p className="font-bold text-sm">
              You are about to permanently remove {selectedUsersList.length} account(s):
            </p>
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {selectedUsersList.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 bg-black/20 rounded-xl px-3 py-1.5"
                >
                  <span className="truncate font-semibold">
                    {u.name} <span className="opacity-75">({u.email})</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/15 shrink-0">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
            <p className="opacity-90 pt-1">
              Any assigned hostel beds for selected student accounts will be released automatically.
            </p>
          </div>
          <div className="pt-2 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              disabled={deletingBulk}
              onClick={() => setBulkDeleteModalOpen(false)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingBulk || selectedUsersList.length === 0}
              onClick={handleBulkDeleteUsers}
              className="glass-btn-rose inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {deletingBulk ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Confirm Delete ({selectedUsersList.length})
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 pb-8">
          <div className="glass-card rounded-3xl h-24 animate-pulse" />
          <div className="glass-card rounded-3xl h-80 animate-pulse" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
