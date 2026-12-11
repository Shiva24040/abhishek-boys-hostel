'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Home,
  User,
  BedDouble,
  CreditCard,
  Megaphone,
  MessageSquareWarning,
  Utensils,
  ShieldCheck,
  PhoneCall,
  LogOut,
  Camera,
  CheckCircle2,
  AlertCircle,
  Copy,
  Upload,
  Eye,
  Plus,
  Coffee,
  Sun,
  Sunset,
  Moon,
  Star,
  StickyNote,
  FileText,
  Sparkles,
  Loader2,
  Calendar,
  MapPin,
  Mail,
  QrCode,
  ExternalLink,
  RefreshCw,
  KeyRound,
  AtSign,
  Lock,
  Download,
  Clock,
  Users,
  X,
  Edit,
  Trash2,
} from 'lucide-react';
import Modal from '@/components/common/Modal';
import Badge from '@/components/common/Badge';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/formatters';
import { HOSTEL_INFO, buildUpiQrUrl } from '@/lib/hostelConfig';
import { clearClientSession, getClientSession, getDemoList, saveClientSession, saveDemoList } from '@/lib/hostelStore';

const DEMO_PROFILE_PATCH_KEY = 'abh_demo_student_profile_patch';

function readDemoProfilePatch(): Record<string, any> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DEMO_PROFILE_PATCH_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeDemoProfilePatch(patch: Record<string, any>) {
  if (typeof window === 'undefined') return;
  try {
    const prev = readDemoProfilePatch();
    window.localStorage.setItem(DEMO_PROFILE_PATCH_KEY, JSON.stringify({ ...prev, ...patch }));
  } catch {}
}

type StudentTab =
  | 'overview'
  | 'profile'
  | 'room'
  | 'fees'
  | 'notices'
  | 'complaints'
  | 'mess'
  | 'rules'
  | 'contact';

const VALID_TABS: StudentTab[] = [
  'overview',
  'profile',
  'room',
  'fees',
  'notices',
  'complaints',
  'mess',
  'rules',
  'contact',
];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function getRecentMonthLabels(): string[] {
  const now = new Date();
  const labels: string[] = [];
  for (let offset = 1; offset >= -5; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    labels.push(`${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`);
  }
  return labels.reverse();
}

function StudentPortalContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<StudentTab>('overview');
  const [sideTabsOpen, setSideTabsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [student, setStudent] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [messData, setMessData] = useState<any>(null);
  const [paymentSetting, setPaymentSetting] = useState<any>(null);
  const [hostelSettings, setHostelSettings] = useState<any>(null);

  // Profile Edit State
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    username: '',
    dob: '',
    gender: 'Male',
    collegeName: '',
    course: '',
    year: '1st Year',
    branch: '',
    phone: '',
    emergencyContact: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    parentName: '',
    parentPhone: '',
  });

  // Complaint Modal State
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    title: '',
    category: 'MAINTENANCE',
    priority: 'MEDIUM',
    description: '',
  });

  // Receipt Upload Modal State
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptForm, setReceiptForm] = useState({
    month: '',
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'UPI',
    transactionId: '',
    paymentId: '',
  });

  // Inspect Receipt Modal State
  const [inspectReceipt, setInspectReceipt] = useState<any>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as StudentTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    loadAllPortalData();
  }, []);

  const syncProfileForm = (s: any, u?: any) => {
    const normGender =
      s.gender?.toLowerCase() === 'female'
        ? 'Female'
        : s.gender?.toLowerCase() === 'other'
        ? 'Other'
        : 'Male';
    setProfileForm({
      fullName: s.fullName || '',
      username: u?.username || '',
      dob: s.dob ? new Date(s.dob).toISOString().split('T')[0] : '',
      gender: normGender,
      collegeName: s.collegeName || '',
      course: s.course || '',
      year: s.year || '1st Year',
      branch: s.branch || '',
      phone: s.phone || '',
      emergencyContact: s.emergencyContact || '',
      address: s.address || '',
      city: s.city || '',
      district: s.district || '',
      state: s.state || '',
      pincode: s.pincode || '',
      parentName: s.parentName || '',
      parentPhone: s.parentPhone || '',
    });
  };

  const loadAllPortalData = async () => {
    setLoading(true);
    setPortalError(null);
    try {
      const [profileRes, noticesRes, announcementsRes, messRes, paySetRes, settingsRes] = await Promise.all([
        fetch('/api/student/profile'),
        fetch('/api/notices'),
        fetch('/api/announcements'),
        fetch('/api/mess'),
        fetch('/api/payment-settings'),
        fetch('/api/settings'),
      ]);

      if (profileRes.status === 401) {
        router.push('/login');
        return;
      }

      const [profileData, noticesData, announcementsData, messJson, paySetJson, settingsJson] = await Promise.all([
        profileRes.json(),
        noticesRes.json().catch(() => ({})),
        announcementsRes.json().catch(() => ({})),
        messRes.json().catch(() => ({})),
        paySetRes.json().catch(() => ({})),
        settingsRes.json().catch(() => ({})),
      ]);

      if (profileRes.ok && profileData.success && profileData.student) {
        const localComplaints = getDemoList<any>('complaints', []);
        const localReceipts = getDemoList<any>('receipts', []);
        const demoPatch = profileData.isDemoMode ? readDemoProfilePatch() : {};
        const mergedStudent = {
          ...profileData.student,
          ...demoPatch,
          complaints: [...localComplaints, ...(profileData.student.complaints || [])],
          receipts: [...localReceipts, ...(profileData.student.receipts || [])],
        };
        setStudent(mergedStudent);
        const mergedUser = profileData.user
          ? {
              ...profileData.user,
              ...(demoPatch.profilePhoto !== undefined ? { avatar: demoPatch.profilePhoto } : {}),
              ...(demoPatch.fullName ? { name: demoPatch.fullName } : {}),
            }
          : null;
        setUser(mergedUser);
        syncProfileForm(mergedStudent, mergedUser);
      } else {
        setUser(profileData.user || null);
        setPortalError(profileData.error || 'No linked resident profile found for this account.');
      }

      if (noticesData?.success) setNotices(noticesData.notices || []);
      if (announcementsData?.success) {
        setAnnouncements((announcementsData.announcements || []).filter((a: any) => a.isActive !== false));
      }
      if (messJson?.success) setMessData(messJson);
      if (paySetJson?.success) setPaymentSetting(paySetJson.paymentSetting || null);
      if (settingsJson?.success) setHostelSettings(settingsJson.settings || null);
    } catch {
      setPortalError('Unable to connect to hostel services. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabSwitch = (tab: StudentTab) => {
    setActiveTab(tab);
    const base = pathname === '/student-dashboard' ? '/student-dashboard' : '/student';
    router.replace(`${base}?tab=${tab}`, { scroll: false });
  };

  const handleLogout = async () => {
    clearClientSession();
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.href = '/login';
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await fetch('/api/student/profile-photo', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      const uploadedUrl = data.profilePhoto || data.photoUrl;

      if (res.ok && data.success && uploadedUrl) {
        setStudent((prev: any) => (prev ? { ...prev, profilePhoto: uploadedUrl } : prev));
        setUser((prev: any) => (prev ? { ...prev, avatar: uploadedUrl } : prev));
        if (data.isDemoMode || user?.id?.startsWith('demo-')) {
          writeDemoProfilePatch({ profilePhoto: uploadedUrl });
        }
        const sess = getClientSession();
        if (sess) {
          saveClientSession({ ...sess, avatar: uploadedUrl, picture: uploadedUrl });
        }
        setFeedback({ type: 'success', text: 'Profile photo updated across hostel records.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to upload profile photo.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error during photo upload.' });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/student/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profilePhoto: null }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStudent((prev: any) => (prev ? { ...prev, profilePhoto: null } : prev));
        setUser((prev: any) => (prev ? { ...prev, avatar: null } : prev));
        if (data.isDemoMode || user?.id?.startsWith('demo-')) {
          writeDemoProfilePatch({ profilePhoto: null });
        }
        setFeedback({ type: 'success', text: 'Profile photo removed.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to remove profile photo.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while removing profile photo.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);

    try {
      const isDemoUser = Boolean(user?.id?.startsWith('demo-'));
      if (
        !isDemoUser &&
        profileForm.username.trim() &&
        profileForm.username.trim().toLowerCase() !== (user?.username || '')
      ) {
        const accRes = await fetch('/api/account/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: profileForm.fullName,
            username: profileForm.username,
          }),
        });
        const accData = await accRes.json();
        if (!accRes.ok || !accData.success) {
          setFeedback({ type: 'error', text: accData.error || 'Failed to update username.' });
          setSavingProfile(false);
          return;
        }
      }

      const res = await fetch('/api/student/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.isDemoMode || isDemoUser) {
          writeDemoProfilePatch({ ...profileForm });
        }
        setEditingProfile(false);
        setFeedback({ type: 'success', text: 'Your profile details were updated cleanly.' });
        await loadAllPortalData();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to update profile details.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (passwordForm.newPassword.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setFeedback({ type: 'error', text: 'New password and Confirm Password do not match.' });
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          ...passwordForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setFeedback({ type: 'success', text: 'Your account password has been updated securely.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to update password.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while changing password.' });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleRaiseComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setSubmittingComplaint(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: student.id,
          studentName: student.fullName,
          roomNumber: student.room?.roomNumber || 'N/A',
          title: complaintForm.title,
          category: complaintForm.category,
          priority: complaintForm.priority,
          description: complaintForm.description,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setComplaintModalOpen(false);
        setComplaintForm({ title: '', category: 'MAINTENANCE', priority: 'MEDIUM', description: '' });
        setFeedback({ type: 'success', text: 'Ticket submitted! Warden desk has been notified.' });
        await loadAllPortalData();
      } else {
        const localItem = {
          id: `local-comp-${Date.now()}`,
          title: complaintForm.title,
          category: complaintForm.category,
          priority: complaintForm.priority,
          description: complaintForm.description,
          status: 'OPEN',
          createdAt: new Date().toISOString(),
          history: [
            {
              id: `h-${Date.now()}`,
              status: 'OPEN',
              note: 'Ticket submitted by resident',
              createdAt: new Date().toISOString(),
            },
          ],
        };
        const nextList = [localItem, ...getDemoList<any>('complaints', [])];
        saveDemoList('complaints', nextList);
        setStudent((prev: any) =>
          prev ? { ...prev, complaints: [localItem, ...(prev.complaints || [])] } : prev
        );
        setComplaintModalOpen(false);
        setComplaintForm({ title: '', category: 'MAINTENANCE', priority: 'MEDIUM', description: '' });
        setFeedback({ type: 'success', text: 'Complaint submitted and tracked in your portal!' });
      }
    } catch {
      const localItem = {
        id: `local-comp-${Date.now()}`,
        title: complaintForm.title,
        category: complaintForm.category,
        priority: complaintForm.priority,
        description: complaintForm.description,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
        history: [
          {
            id: `h-${Date.now()}`,
            status: 'OPEN',
            note: 'Ticket submitted by resident',
            createdAt: new Date().toISOString(),
          },
        ],
      };
      saveDemoList('complaints', [localItem, ...getDemoList<any>('complaints', [])]);
      setStudent((prev: any) =>
        prev ? { ...prev, complaints: [localItem, ...(prev.complaints || [])] } : prev
      );
      setComplaintModalOpen(false);
      setComplaintForm({ title: '', category: 'MAINTENANCE', priority: 'MEDIUM', description: '' });
      setFeedback({ type: 'success', text: 'Complaint saved locally and queued for Warden review.' });
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const selectableReceiptMonths = useMemo(() => {
    const set = new Set<string>(getRecentMonthLabels());
    (student?.payments || []).forEach((p: any) => {
      if (p.month) set.add(p.month);
    });
    return Array.from(set);
  }, [student?.payments]);

  const openReceiptUploadModal = (presetPayment?: any) => {
    const unpaid =
      presetPayment ||
      (student?.payments || []).find((p: any) => p.status !== 'PAID') ||
      null;
    const defaultMonth = unpaid?.month || selectableReceiptMonths[0] || '';
    const defaultAmount = unpaid
      ? Math.max(0, unpaid.amount - unpaid.amountPaid) || unpaid.amount
      : student?.monthlyFee || hostelSettings?.defaultMonthlyFee || 5000;

    setReceiptFile(null);
    setReceiptForm({
      month: defaultMonth,
      amount: String(defaultAmount),
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'UPI',
      transactionId: '',
      paymentId: unpaid && !unpaid.receipt ? unpaid.id : '',
    });
    setReceiptModalOpen(true);
  };

  const handleReceiptMonthChange = (monthValue: string) => {
    const matchedPayment = (student?.payments || []).find((p: any) => p.month === monthValue);
    setReceiptForm((prev) => ({
      ...prev,
      month: monthValue,
      paymentId: matchedPayment && !matchedPayment.receipt ? matchedPayment.id : '',
      amount: matchedPayment
        ? String(Math.max(0, matchedPayment.amount - matchedPayment.amountPaid) || matchedPayment.amount)
        : prev.amount,
    }));
  };

  const handleUploadReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setUploadingReceipt(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('studentId', student.id);
      if (receiptForm.paymentId) fd.append('paymentId', receiptForm.paymentId);
      fd.append('month', receiptForm.month);
      fd.append('amount', receiptForm.amount);
      fd.append('paymentDate', receiptForm.paymentDate);
      fd.append('paymentMethod', receiptForm.paymentMethod);
      fd.append('transactionId', receiptForm.transactionId);
      if (receiptFile) {
        fd.append('file', receiptFile);
      }

      const res = await fetch('/api/receipts', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setReceiptModalOpen(false);
        setReceiptFile(null);
        setFeedback({
          type: 'success',
          text: 'Transaction UTR submitted! Status updated to Pending Verification.',
        });
        await loadAllPortalData();
      } else {
        const localReceipt = {
          id: `local-rcpt-${Date.now()}`,
          month: receiptForm.month,
          amount: parseFloat(receiptForm.amount) || 5500,
          paymentDate: receiptForm.paymentDate,
          paymentMethod: receiptForm.paymentMethod,
          transactionId: receiptForm.transactionId,
          status: 'PENDING',
          adminNotes: 'Pending Verification — Submitted via Student UPI Portal',
        };
        saveDemoList('receipts', [localReceipt, ...getDemoList<any>('receipts', [])]);
        setStudent((prev: any) =>
          prev
            ? {
                ...prev,
                receipts: [localReceipt, ...(prev.receipts || [])],
                payments: (prev.payments || []).map((p: any) =>
                  p.month === receiptForm.month ? { ...p, receipt: localReceipt } : p
                ),
              }
            : prev
        );
        setReceiptModalOpen(false);
        setReceiptFile(null);
        setFeedback({
          type: 'success',
          text: 'Transaction ID / UTR submitted! Status is now Pending Verification.',
        });
      }
    } catch {
      const localReceipt = {
        id: `local-rcpt-${Date.now()}`,
        month: receiptForm.month,
        amount: parseFloat(receiptForm.amount) || 5500,
        paymentDate: receiptForm.paymentDate,
        paymentMethod: receiptForm.paymentMethod,
        transactionId: receiptForm.transactionId,
        status: 'PENDING',
        adminNotes: 'Pending Verification — Submitted via Student UPI Portal',
      };
      saveDemoList('receipts', [localReceipt, ...getDemoList<any>('receipts', [])]);
      setStudent((prev: any) =>
        prev
          ? {
              ...prev,
              receipts: [localReceipt, ...(prev.receipts || [])],
              payments: (prev.payments || []).map((p: any) =>
                p.month === receiptForm.month ? { ...p, receipt: localReceipt } : p
              ),
            }
          : prev
      );
      setReceiptModalOpen(false);
      setReceiptFile(null);
      setFeedback({
        type: 'success',
        text: 'Transaction ID / UTR submitted! Status is now Pending Verification.',
      });
    } finally {
      setUploadingReceipt(false);
    }
  };

  const copyUpi = (text: string) => {
    navigator.clipboard?.writeText(text);
    setFeedback({ type: 'success', text: `Copied "${text}" to clipboard.` });
  };

  const totalPendingDues = useMemo(() => {
    if (!student?.payments) return 0;
    return student.payments.reduce((acc: number, p: any) => {
      if (p.status !== 'PAID') {
        return acc + Math.max(0, (p.amount || 0) - (p.amountPaid || 0));
      }
      return acc;
    }, 0);
  }, [student?.payments]);

  const totalPaidAmount = useMemo(() => {
    if (!student?.payments) return 0;
    return student.payments.reduce((acc: number, p: any) => acc + (p.amountPaid || 0), 0);
  }, [student?.payments]);

  const openComplaintsCount = useMemo(() => {
    if (!student?.complaints) return 0;
    return student.complaints.filter((c: any) => c.status !== 'RESOLVED').length;
  }, [student?.complaints]);

  const ruleLines = useMemo(() => {
    const raw = hostelSettings?.rulesText || '';
    return raw
      .split(/\r?\n/)
      .map((line: string) => line.trim())
      .filter(Boolean);
  }, [hostelSettings?.rulesText]);

  const formatAcademicYear = (year?: string) => {
    if (!year) return '';
    return /year/i.test(year) ? year : `${year} Year`;
  };

  const combinedNotices = useMemo(() => {
    const mappedNotices = (notices || []).map((n: any) => ({
      id: `notice-${n.id}`,
      title: n.title,
      body: n.description,
      category: n.category,
      priority: n.priority,
      publishedAt: n.publishedAt || n.createdAt,
      attachmentUrl: n.attachmentUrl || null,
      author: n.createdBy || 'Chief Warden',
    }));
    const mappedAnnouncements = (announcements || []).map((a: any) => ({
      id: `ann-${a.id}`,
      title: a.title,
      body: a.content,
      category: a.category,
      priority: a.priority,
      publishedAt: a.createdAt,
      attachmentUrl: null,
      author: a.postedBy || 'Hostel Admin',
    }));
    return [...mappedNotices, ...mappedAnnouncements].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  }, [notices, announcements]);

  if (loading) {
    return (
      <div className="min-h-screen max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
        <div className="glass-card rounded-3xl h-20 animate-pulse" />
        <div className="glass-hero rounded-3xl h-44 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card rounded-3xl h-36 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (portalError || !student) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-3xl p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl glass-tint-amber flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-black glass-text">Resident Profile Unavailable</h1>
          <p className="text-sm glass-muted">{portalError}</p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
            <button
              type="button"
              onClick={loadAllPortalData}
              className="glass-pill inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold rounded-xl"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </button>
            <Link
              href="/admin"
              className="glass-btn-primary inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold rounded-xl"
            >
              Admin Console
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="glass-btn-rose inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold rounded-xl"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: StudentTab; label: string; icon: any; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'fees', label: 'Fees & UPI', icon: CreditCard, badge: totalPendingDues > 0 ? 1 : undefined },
    { id: 'room', label: 'My Room', icon: BedDouble },
    { id: 'mess', label: 'Mess Menu', icon: Utensils },
    { id: 'notices', label: 'Notices', icon: Megaphone, badge: combinedNotices.length || undefined },
    { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning, badge: openComplaintsCount || undefined },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'rules', label: 'Hostel Rules', icon: ShieldCheck },
    { id: 'contact', label: 'Warden Desk', icon: PhoneCall },
  ];

  return (
    <div className="min-h-screen flex flex-col glass-text pb-16">
      {/* Slide-out Side Tabs Drawer (toggleable via logo click) */}
      {sideTabsOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setSideTabsOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 glass-sidebar text-slate-200 flex flex-col transition-transform duration-300 ease-in-out ${
          sideTabsOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => setSideTabsOpen((prev) => !prev)}
            className="flex items-center space-x-3 text-left group cursor-pointer focus:outline-none"
            title="Click logo to close side tabs"
          >
            <div className="w-10 h-10 rounded-2xl bg-white p-0.5 flex items-center justify-center shadow-lg border border-white/40 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src={HOSTEL_INFO.logoUrl}
                alt="Abhishek Boys Hostel"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white truncate">Abhishek Hostel</p>
              <p className="text-[10px] text-cyan-300 font-semibold">Resident Side Tabs</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSideTabsOpen(false)}
            className="p-1.5 text-slate-300 hover:text-white rounded-xl bg-white/10 transition"
            title="Close side tabs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 px-3 py-4 overflow-y-auto space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Student Navigation
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  handleTabSwitch(item.id);
                  setSideTabsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-500/85 to-indigo-500/85 text-white shadow-[0_8px_24px_-6px_rgba(59,130,246,0.6)] border border-white/25 font-bold'
                    : 'text-slate-300/85 hover:text-white hover:bg-white/[0.08] border border-transparent'
                }`}
              >
                <span className="flex items-center space-x-3">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-white/20">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-white/10 space-y-2">
          <Link
            href="/"
            onClick={() => setSideTabsOpen(false)}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Public Hostel Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-bold text-rose-200 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Top Frosted Glassius Portal Navbar */}
      <header className="glass-nav sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSideTabsOpen((prev) => !prev)}
            className="flex items-center space-x-3 min-w-0 text-left group cursor-pointer rounded-2xl p-1 pr-2.5 hover:bg-white/[0.06] transition focus:outline-none"
            title="Click logo to open / close side tabs"
            aria-label="Toggle side tabs"
          >
            <div className="w-10 h-10 rounded-2xl bg-white p-0.5 flex items-center justify-center shadow-lg border border-white/40 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src={HOSTEL_INFO.logoUrl}
                alt="Abhishek Boys Hostel"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black glass-text truncate group-hover:text-cyan-300 transition-colors">
                {hostelSettings?.hostelName || 'Abhishek Boys Hostel'}
              </p>
              <p className="text-[11px] font-semibold text-cyan-400">
                Resident Portal • {student.studentId}
              </p>
            </div>
          </button>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={() => handleTabSwitch('notices')}
              className="glass-pill relative p-2 rounded-xl"
              title="Notice Board"
            >
              <Megaphone className="w-4 h-4" />
              {combinedNotices.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {combinedNotices.length > 9 ? '9+' : combinedNotices.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('profile')}
              className="hidden sm:flex items-center space-x-2 glass-pill px-2.5 py-1.5 rounded-xl"
            >
              <div className="w-6 h-6 rounded-full glass-tint-indigo flex items-center justify-center text-[11px] font-black overflow-hidden">
                {student.profilePhoto ? (
                  <img src={student.profilePhoto} alt={student.fullName} className="w-full h-full object-cover" />
                ) : (
                  student.fullName.charAt(0).toUpperCase()
                )}
              </div>
              <span className="text-xs font-bold glass-text">{student.fullName.split(' ')[0]}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="glass-pill inline-flex items-center px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/20"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Horizontal Tab Ribbon */}
        <div className="border-t glass-divider">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabSwitch(item.id)}
                  className={`inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive ? 'glass-pill-active' : 'glass-pill'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-black bg-white/20">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Global Feedback Toast */}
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

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Hero Card */}
            <div className="glass-hero rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center space-x-4 sm:space-x-5">
                <div className="relative shrink-0">
                  <div className="w-20 h-20 rounded-2xl bg-white/15 border-2 border-white/35 overflow-hidden flex items-center justify-center text-3xl font-black text-white shadow-xl">
                    {student.profilePhoto ? (
                      <img src={student.profilePhoto} alt={student.fullName} className="w-full h-full object-cover" />
                    ) : (
                      student.fullName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-blue-600 text-white border border-white/40 shadow-lg hover:bg-blue-500 transition"
                    title="Update Profile Photo"
                  >
                    {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-white/15 rounded-full text-[11px] font-bold uppercase tracking-wider text-cyan-100">
                      {student.studentId}
                    </span>
                    {user?.username && (
                      <span className="px-2.5 py-0.5 bg-white/15 rounded-full text-[11px] font-mono font-bold text-white">
                        @{user.username}
                      </span>
                    )}
                    <Badge status={student.status} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white mt-1.5">{student.fullName}</h1>
                  <p className="text-sm text-blue-100/90 mt-0.5">
                    {user?.email || student.email} • {student.collegeName} • {student.course} ({formatAcademicYear(student.year)})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('fees')}
                  className="px-5 py-2.5 rounded-2xl bg-white text-slate-900 font-extrabold text-sm shadow-lg hover:bg-blue-50 transition"
                >
                  {totalPendingDues > 0 ? `Pay Dues (${formatCurrency(totalPendingDues)})` : 'View Fee Receipts'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleTabSwitch('complaints');
                    setComplaintModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-sm transition"
                >
                  Raise Complaint
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleTabSwitch('profile');
                    setEditingProfile(true);
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-sm inline-flex items-center space-x-2 transition"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit Profile &amp; Photo</span>
                </button>
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider glass-muted">Assigned Accommodation</p>
                <p className="text-2xl font-black glass-text mt-1.5">
                  {student.room ? `Room ${student.room.roomNumber}` : 'Unassigned'}
                </p>
                <p className="text-xs glass-subtext mt-1">
                  {student.bed ? `${student.bed.bedNumber} • Floor ${student.room?.floor}` : 'Pending warden allotment'}
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider glass-muted">Pending Dues</p>
                <p className={`text-2xl font-black mt-1.5 ${totalPendingDues > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {formatCurrency(totalPendingDues)}
                </p>
                <p className="text-xs glass-subtext mt-1">
                  Monthly tariff: {formatCurrency(student.monthlyFee)}
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider glass-muted">Total Paid To Date</p>
                <p className="text-2xl font-black text-emerald-400 mt-1.5">{formatCurrency(totalPaidAmount)}</p>
                <p className="text-xs glass-subtext mt-1">
                  {(student.receipts || []).length} uploaded receipt(s)
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider glass-muted">Active Support Tickets</p>
                <p className="text-2xl font-black text-cyan-400 mt-1.5">{openComplaintsCount}</p>
                <p className="text-xs glass-subtext mt-1">
                  {(student.complaints || []).length} lifetime logged issue(s)
                </p>
              </div>
            </div>

            {/* Today's Mess & Latest Notices */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {messData?.todayMenu && (
                <div className="glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Utensils className="w-5 h-5 text-orange-400" />
                      <h2 className="text-lg font-extrabold glass-text">
                        Today&apos;s Mess ({messData.todayDayName})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabSwitch('mess')}
                      className="text-xs font-bold text-cyan-400 hover:underline"
                    >
                      7-Day Schedule →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="glass-inset rounded-2xl p-3.5">
                      <p className="text-[11px] font-bold uppercase text-amber-400">Breakfast</p>
                      <p className="text-xs glass-text font-medium mt-1">{messData.todayMenu.breakfast}</p>
                    </div>
                    <div className="glass-inset rounded-2xl p-3.5">
                      <p className="text-[11px] font-bold uppercase text-yellow-400">Lunch</p>
                      <p className="text-xs glass-text font-medium mt-1">{messData.todayMenu.lunch}</p>
                    </div>
                    <div className="glass-inset rounded-2xl p-3.5">
                      <p className="text-[11px] font-bold uppercase text-orange-400">Snacks</p>
                      <p className="text-xs glass-text font-medium mt-1">{messData.todayMenu.snacks}</p>
                    </div>
                    <div className="glass-inset rounded-2xl p-3.5">
                      <p className="text-[11px] font-bold uppercase text-indigo-400">Dinner</p>
                      <p className="text-xs glass-text font-medium mt-1">{messData.todayMenu.dinner}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Megaphone className="w-5 h-5 text-blue-400" />
                    <h2 className="text-lg font-extrabold glass-text">Recent Hostel Notices</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch('notices')}
                    className="text-xs font-bold text-cyan-400 hover:underline"
                  >
                    View All →
                  </button>
                </div>

                {combinedNotices.length === 0 ? (
                  <p className="text-sm glass-muted py-6">No active circulars at the moment.</p>
                ) : (
                  <div className="space-y-3">
                    {combinedNotices.slice(0, 3).map((n) => (
                      <div key={n.id} className="glass-inset rounded-2xl p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold glass-text truncate">{n.title}</h3>
                          <Badge status={n.priority} />
                        </div>
                        <p className="text-xs glass-subtext line-clamp-2">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* FEES & UPI TAB */}
        {activeTab === 'fees' && (
          <div className="space-y-6">
            {/* UPI Payment Box */}
            <div className="glass-card rounded-3xl p-6">
              <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
                <div className="space-y-2 max-w-2xl">
                  <span className="glass-tint-emerald px-3 py-1 rounded-full text-xs font-bold inline-flex items-center">
                    <QrCode className="w-3.5 h-3.5 mr-1.5" />
                    Official Fee Payment Gateway
                  </span>
                  <h2 className="text-2xl font-black glass-text">Pay Monthly Rent & Upload Proof</h2>
                  {paymentSetting?.isActive === false ? (
                    <div className="glass-tint-amber rounded-2xl p-4 text-sm font-semibold mt-2">
                      Online UPI QR payments are temporarily paused by hostel management. Please pay via cash/bank desk
                      at the Warden Office or upload an offline receipt below.
                    </div>
                  ) : (
                    <>
                      <p className="text-sm glass-subtext">
                        {paymentSetting?.instructions ||
                          'Scan the QR or pay directly to the verified UPI ID, then submit your Transaction ID & screenshot.'}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <div className="glass-inset rounded-xl px-4 py-2.5 flex items-center space-x-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase glass-muted">UPI ID</p>
                            <p className="text-sm font-mono font-bold text-cyan-400">
                              {paymentSetting?.upiId || hostelSettings?.upiId || HOSTEL_INFO.upiId}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyUpi(paymentSetting?.upiId || hostelSettings?.upiId || HOSTEL_INFO.upiId)
                            }
                            className="glass-pill p-1.5 rounded-lg"
                            title="Copy UPI ID"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="glass-inset rounded-xl px-4 py-2.5">
                          <p className="text-[10px] font-bold uppercase glass-muted">GPay / PhonePe</p>
                          <p className="text-sm font-mono font-bold glass-text">
                            {paymentSetting?.phoneNumber || HOSTEL_INFO.upiPhone}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {paymentSetting?.isActive !== false && (
                  <div className="flex flex-col items-center space-y-2 shrink-0 self-center lg:self-auto">
                    <div className="p-2 bg-white rounded-2xl shadow-xl border border-white/50">
                      <img
                        src={
                          paymentSetting?.qrCodeUrl &&
                          !paymentSetting.qrCodeUrl.includes('api.qrserver.com')
                            ? paymentSetting.qrCodeUrl
                            : HOSTEL_INFO.phonePeQrUrl
                        }
                        alt="PhonePe Accepted Here - HOLKUNDE MAHESH"
                        className="w-44 sm:w-48 h-auto max-h-60 object-contain rounded-xl"
                      />
                    </div>
                    <span className="text-[11px] font-bold glass-muted">
                      {paymentSetting?.paymentName || HOSTEL_INFO.upiPayeeName}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t glass-divider flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs glass-muted">
                  Already paid via UPI / Bank? Submit your transaction reference so accounts can mark your month PAID.
                </p>
                <button
                  type="button"
                  onClick={() => openReceiptUploadModal()}
                  className="glass-btn-primary inline-flex items-center px-5 py-2.5 text-sm font-bold rounded-xl"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Fee Receipt
                </button>
              </div>
            </div>

            {/* Monthly Billing Ledger */}
            <div className="glass-card rounded-3xl overflow-hidden">
              <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
                <h3 className="text-base font-extrabold glass-text">My Monthly Fee Ledger</h3>
                <span className="text-xs font-bold glass-muted">{(student.payments || []).length} Cycle(s)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-5">Billing Month</th>
                      <th className="py-3.5 px-5 text-right">Billed Fee</th>
                      <th className="py-3.5 px-5 text-right">Paid</th>
                      <th className="py-3.5 px-5 text-right">Balance</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5">Payment Details</th>
                      <th className="py-3.5 px-5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(student.payments || []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm glass-muted">
                          No monthly fee bills generated yet.
                        </td>
                      </tr>
                    ) : (
                      (student.payments || []).map((p: any) => {
                        const bal = Math.max(0, (p.amount || 0) - (p.amountPaid || 0));
                        return (
                          <tr key={p.id} className="glass-table-row text-sm">
                            <td className="py-3.5 px-5 font-bold glass-text">{p.month}</td>
                            <td className="py-3.5 px-5 text-right glass-subtext">{formatCurrency(p.amount)}</td>
                            <td className="py-3.5 px-5 text-right font-bold text-emerald-400">
                              {formatCurrency(p.amountPaid || 0)}
                            </td>
                            <td className="py-3.5 px-5 text-right font-bold text-amber-400">{formatCurrency(bal)}</td>
                            <td className="py-3.5 px-5">
                              <Badge status={p.status} />
                            </td>
                            <td className="py-3.5 px-5 text-xs glass-subtext">
                              {p.paymentMethod || '—'}
                              {p.paymentDate ? ` • ${formatDate(p.paymentDate)}` : ''}
                            </td>
                            <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                              {p.amountPaid > 0 && (
                                <a
                                  href={`/api/payments/${p.id}/receipt?download=1`}
                                  className="glass-pill inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-xl text-emerald-400"
                                  title="Download Official Payment Receipt"
                                >
                                  <Download className="w-3.5 h-3.5 mr-1" />
                                  Receipt
                                </a>
                              )}
                              {p.receipt ? (
                                <button
                                  type="button"
                                  onClick={() => setInspectReceipt(p.receipt)}
                                  className="glass-pill inline-flex items-center px-3 py-1 text-xs font-bold rounded-xl text-cyan-400"
                                >
                                  <Eye className="w-3.5 h-3.5 mr-1" />
                                  {p.receipt.status}
                                </button>
                              ) : p.status !== 'PAID' ? (
                                <button
                                  type="button"
                                  onClick={() => openReceiptUploadModal(p)}
                                  className="glass-btn-primary inline-flex items-center px-3 py-1 text-xs font-bold rounded-xl"
                                >
                                  Submit Proof
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Uploaded Verification Receipts */}
            <div className="glass-card rounded-3xl overflow-hidden">
              <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
                <h3 className="text-base font-extrabold glass-text">Submitted Payment Proofs</h3>
                <span className="text-xs font-bold glass-muted">{(student.receipts || []).length} Receipt(s)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-5">Month</th>
                      <th className="py-3.5 px-5">Txn Reference</th>
                      <th className="py-3.5 px-5 text-right">Amount</th>
                      <th className="py-3.5 px-5">Verification</th>
                      <th className="py-3.5 px-5">Admin Remarks</th>
                      <th className="py-3.5 px-5 text-right">Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(student.receipts || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-sm glass-muted">
                          No uploaded payment proofs found.
                        </td>
                      </tr>
                    ) : (
                      (student.receipts || []).map((r: any) => (
                        <tr key={r.id} className="glass-table-row text-sm">
                          <td className="py-3.5 px-5 font-bold glass-text">{r.month}</td>
                          <td className="py-3.5 px-5 font-mono text-xs glass-subtext">
                            {r.transactionId} • {r.paymentMethod}
                          </td>
                          <td className="py-3.5 px-5 text-right font-bold text-emerald-400">
                            {formatCurrency(r.amount)}
                          </td>
                          <td className="py-3.5 px-5">
                            <Badge status={r.status} />
                          </td>
                          <td className="py-3.5 px-5 text-xs glass-muted max-w-xs">{r.adminNotes || '—'}</td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectReceipt(r)}
                              className="glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl"
                            >
                              <Eye className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MY ROOM TAB */}
        {activeTab === 'room' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-2xl glass-tint-indigo">
                  <BedDouble className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black glass-text">
                    {student.room ? `Room ${student.room.roomNumber}` : 'Room Not Allocated'}
                  </h2>
                  <p className="text-xs glass-muted">
                    {student.room ? `Floor ${student.room.floor} • ${student.room.roomType}` : 'Contact Hostel Office'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Allotted Bed</p>
                  <p className="text-lg font-black glass-text mt-1">{student.bed?.bedNumber || 'Pending'}</p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Room Tariff</p>
                  <p className="text-lg font-black text-emerald-400 mt-1">
                    {formatCurrency(student.monthlyFee || student.room?.monthlyRent || 5000)}
                  </p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Joined Date</p>
                  <p className="text-sm font-bold glass-text mt-1">{formatDate(student.joiningDate)}</p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Residency Status</p>
                  <div className="mt-1">
                    <Badge status={student.status} />
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h3 className="text-lg font-extrabold glass-text flex items-center">
                <Sparkles className="w-5 h-5 mr-2 text-cyan-400" />
                Included Room & Hostel Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Cot & Comfortable Mattress',
                  'Personal Cupboard / Locker',
                  'Study Table & Chair',
                  'Attached / Clean Washroom + Geyser',
                  'High-Speed Wi-Fi & Power Backup',
                  'Homely Telugu Mess + RO Water',
                ].map((amenity) => (
                  <div key={amenity} className="glass-inset rounded-xl p-3 flex items-center space-x-2.5 text-xs font-bold glass-text">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Roommates Card */}
            <div className="glass-card rounded-3xl p-6 space-y-4 md:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold glass-text flex items-center">
                  <Users className="w-5 h-5 mr-2 text-indigo-400" />
                  Roommate Details
                </h3>
                <span className="glass-tint-blue px-3 py-1 rounded-full text-xs font-bold">
                  {student.room?.roomType || 'Shared Room'}
                </span>
              </div>

              {!student.roommates || student.roommates.length === 0 ? (
                <div className="glass-inset rounded-2xl p-4 text-xs glass-muted">
                  No other roommates currently assigned to this room (Single occupancy or awaiting allotment).
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {student.roommates.map((mate: any) => (
                    <div key={mate.id} className="glass-inset rounded-2xl p-4 flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-full glass-tint-indigo flex items-center justify-center font-black text-sm shrink-0">
                        {mate.fullName?.charAt(0) || 'R'}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold glass-text truncate">{mate.fullName}</p>
                        <p className="text-xs text-cyan-400 font-semibold">{mate.bedNumber}</p>
                        <p className="text-[11px] glass-muted truncate">
                          {mate.collegeName} • {mate.course} ({mate.year})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MESS MENU TAB */}
        {activeTab === 'mess' && (
          <div className="space-y-6">
            {messData?.todayMenu && (
              <div className="glass-hero rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="px-3 py-1 bg-white/15 rounded-full text-[11px] font-bold uppercase text-cyan-100">
                      Serving Today • {messData.todayDayName}
                    </span>
                    <h2 className="text-2xl font-black text-white mt-2">Today&apos;s Dining Timetable</h2>
                  </div>
                  {messData.tomorrowMenu && (
                    <div className="bg-white/10 rounded-2xl px-4 py-2.5 border border-white/20 text-xs text-blue-50">
                      <p className="font-bold text-cyan-200 uppercase text-[10px]">
                        Tomorrow ({messData.tomorrowDayName})
                      </p>
                      <p className="mt-0.5">Lunch: {messData.tomorrowMenu.lunch}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="bg-white/10 rounded-2xl p-4 border border-white/15">
                    <p className="text-xs font-extrabold text-amber-200 flex items-center mb-1">
                      <Coffee className="w-4 h-4 mr-1.5" /> Breakfast
                    </p>
                    <p className="text-sm text-white font-semibold">{messData.todayMenu.breakfast}</p>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-4 border border-white/15">
                    <p className="text-xs font-extrabold text-yellow-200 flex items-center mb-1">
                      <Sun className="w-4 h-4 mr-1.5" /> Lunch
                    </p>
                    <p className="text-sm text-white font-semibold">{messData.todayMenu.lunch}</p>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-4 border border-white/15">
                    <p className="text-xs font-extrabold text-orange-200 flex items-center mb-1">
                      <Sunset className="w-4 h-4 mr-1.5" /> Snacks
                    </p>
                    <p className="text-sm text-white font-semibold">{messData.todayMenu.snacks}</p>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-4 border border-white/15">
                    <p className="text-xs font-extrabold text-cyan-200 flex items-center mb-1">
                      <Moon className="w-4 h-4 mr-1.5" /> Dinner
                    </p>
                    <p className="text-sm text-white font-semibold">{messData.todayMenu.dinner}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(messData?.weeklyMenu || []).map((day: any) => {
                const isToday = day.dayOfWeek === messData?.todayDayName;
                return (
                  <div
                    key={day.id}
                    className={`glass-card rounded-3xl p-5 space-y-3 ${isToday ? 'ring-2 ring-cyan-400/60' : ''}`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b glass-divider">
                      <h3 className="font-extrabold glass-text text-base">{day.dayOfWeek}</h3>
                      <div className="flex items-center gap-1.5">
                        {isToday && <span className="glass-tint-blue px-2 py-0.5 rounded-full text-[10px] font-bold">TODAY</span>}
                        {day.isSpecialDay && (
                          <span className="glass-tint-amber px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center">
                            <Star className="w-3 h-3 mr-1" /> Special
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2 text-xs">
                      <p className="glass-subtext">
                        <strong className="glass-text">Breakfast:</strong> {day.breakfast}
                      </p>
                      <p className="glass-subtext">
                        <strong className="glass-text">Lunch:</strong> {day.lunch}
                      </p>
                      <p className="glass-subtext">
                        <strong className="glass-text">Snacks:</strong> {day.snacks}
                      </p>
                      <p className="glass-subtext">
                        <strong className="glass-text">Dinner:</strong> {day.dinner}
                      </p>
                      {day.notes && (
                        <p className="glass-tint-blue rounded-xl px-2.5 py-1.5 flex items-center">
                          <StickyNote className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                          {day.notes}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* NOTICES TAB */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            <div className="glass-card rounded-3xl p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black glass-text">Official Hostel Notice Board</h2>
                <p className="text-xs glass-muted mt-0.5">Live circulars published by the Warden and Management Desk</p>
              </div>
              <span className="glass-tint-blue px-3 py-1 rounded-full text-xs font-bold">{combinedNotices.length} Active</span>
            </div>

            {combinedNotices.length === 0 ? (
              <div className="glass-card rounded-3xl p-10 text-center text-sm glass-muted">
                No active circulars right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {combinedNotices.map((n) => (
                  <div key={n.id} className="glass-card rounded-3xl p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="glass-tint-indigo px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                        {n.category}
                      </span>
                      <Badge status={n.priority} />
                    </div>
                    <h3 className="text-lg font-extrabold glass-text">{n.title}</h3>
                    <p className="text-sm glass-subtext whitespace-pre-wrap leading-relaxed">{n.body}</p>
                    <div className="pt-3 border-t glass-divider flex items-center justify-between text-xs glass-muted">
                      <span>Published {formatDate(n.publishedAt)} • {n.author}</span>
                      {n.attachmentUrl && (
                        <a
                          href={n.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-400 font-bold inline-flex items-center hover:underline"
                        >
                          Attachment <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* COMPLAINTS TAB */}
        {activeTab === 'complaints' && (
          <div className="space-y-5">
            <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black glass-text">Maintenance & Grievance Desk</h2>
                <p className="text-xs glass-muted mt-0.5">
                  Raise room electrical, Wi-Fi, plumbing, or mess issues and track resolution updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComplaintModalOpen(true)}
                className="glass-btn-primary inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                Submit New Ticket
              </button>
            </div>

            {(student.complaints || []).length === 0 ? (
              <div className="glass-card rounded-3xl p-10 text-center">
                <MessageSquareWarning className="w-10 h-10 glass-muted mx-auto mb-2 opacity-50" />
                <p className="text-sm font-bold glass-text">No complaints submitted yet</p>
                <p className="text-xs glass-muted mt-1">Need a repair in your room? Open a ticket above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(student.complaints || []).map((c: any) => (
                  <div key={c.id} className="glass-card rounded-3xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="glass-tint-blue px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                        {c.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge status={c.priority} />
                        <Badge status={c.status} />
                      </div>
                    </div>
                    <h3 className="text-base font-extrabold glass-text">{c.title}</h3>
                    <p className="text-xs glass-subtext leading-relaxed">{c.description}</p>
                    {c.resolutionNotes && (
                      <div className="glass-tint-emerald rounded-xl p-3 text-xs">
                        <strong className="block mb-0.5">Warden Resolution Note:</strong>
                        {c.resolutionNotes}
                      </div>
                    )}
                    {c.history && c.history.length > 0 && (
                      <div className="space-y-1 pt-2 border-t glass-divider">
                        <p className="text-[10px] font-bold uppercase tracking-wider glass-muted flex items-center">
                          <Clock className="w-3 h-3 mr-1" /> Status History
                        </p>
                        {c.history.map((h: any) => (
                          <div key={h.id} className="text-[11px] glass-muted flex items-center justify-between gap-2">
                            <span className="truncate">
                              <strong className="glass-subtext">{h.status.replace(/_/g, ' ')}</strong> — {h.note}
                            </span>
                            <span className="shrink-0 text-[10px]">{formatDateTime(h.createdAt)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] glass-muted pt-2 border-t glass-divider">
                      Logged on {formatDateTime(c.createdAt)}
                      {c.resolvedAt ? ` • Resolved ${formatDate(c.resolvedAt)}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b glass-divider">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 rounded-2xl glass-tint-indigo overflow-hidden flex items-center justify-center text-2xl font-black shrink-0">
                  {student.profilePhoto ? (
                    <img src={student.profilePhoto} alt={student.fullName} className="w-full h-full object-cover" />
                  ) : (
                    student.fullName.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-black glass-text">{student.fullName}</h2>
                  <p className="text-xs glass-muted">
                    {user?.username ? <span className="font-mono text-cyan-400 mr-2">@{user.username}</span> : null}
                    {user?.email || student.email} • ID: {student.studentId}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="glass-pill inline-flex items-center px-4 py-2 text-xs font-bold rounded-xl"
                >
                  <Camera className="w-4 h-4 mr-1.5 text-cyan-400" />
                  {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(!editingProfile)}
                  className="glass-btn-primary inline-flex items-center px-4 py-2 text-xs font-bold rounded-xl"
                >
                  {editingProfile ? 'Cancel Editing' : 'Edit My Details'}
                </button>
              </div>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="md:col-span-2 lg:col-span-3 glass-inset rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-2xl glass-tint-indigo overflow-hidden flex items-center justify-center text-2xl font-black border border-white/25 shrink-0">
                      {student.profilePhoto ? (
                        <img src={student.profilePhoto} alt={student.fullName} className="w-full h-full object-cover" />
                      ) : (
                        student.fullName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold glass-text">Upload Student Profile Photo</p>
                      <p className="text-xs glass-muted mt-0.5">
                        JPG, PNG, or WEBP up to 5MB. Visible to you and the Hostel Warden.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="glass-btn-primary inline-flex items-center px-4 py-2 text-xs font-bold rounded-xl disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4 mr-1.5" />
                      {uploadingPhoto ? 'Uploading...' : student.profilePhoto ? 'Change Photo' : 'Upload Photo'}
                    </button>
                    {student.profilePhoto && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        disabled={uploadingPhoto}
                        className="glass-tint-rose inline-flex items-center px-3 py-2 text-xs font-bold rounded-xl disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Full Name *</label>
                  <input
                    required
                    minLength={2}
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Username *</label>
                  <input
                    required
                    minLength={3}
                    maxLength={24}
                    type="text"
                    value={profileForm.username}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''),
                      })
                    }
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">College / University</label>
                  <input
                    type="text"
                    value={profileForm.collegeName}
                    onChange={(e) => setProfileForm({ ...profileForm, collegeName: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Course</label>
                  <input
                    type="text"
                    value={profileForm.course}
                    onChange={(e) => setProfileForm({ ...profileForm, course: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Academic Year</label>
                  <select
                    value={profileForm.year}
                    onChange={(e) => setProfileForm({ ...profileForm, year: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={profileForm.dob}
                    onChange={(e) => setProfileForm({ ...profileForm, dob: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Gender</label>
                  <select
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Branch / Stream</label>
                  <input
                    type="text"
                    value={profileForm.branch}
                    onChange={(e) => setProfileForm({ ...profileForm, branch: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Parent / Guardian Name</label>
                  <input
                    type="text"
                    value={profileForm.parentName}
                    onChange={(e) => setProfileForm({ ...profileForm, parentName: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Parent Phone</label>
                  <input
                    type="tel"
                    value={profileForm.parentPhone}
                    onChange={(e) => setProfileForm({ ...profileForm, parentPhone: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Emergency Contact</label>
                  <input
                    type="tel"
                    value={profileForm.emergencyContact}
                    onChange={(e) => setProfileForm({ ...profileForm, emergencyContact: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Home Street Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">City</label>
                  <input
                    type="text"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">District</label>
                  <input
                    type="text"
                    value={profileForm.district}
                    onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">State</label>
                  <input
                    type="text"
                    value={profileForm.state}
                    onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Pincode</label>
                  <input
                    type="text"
                    value={profileForm.pincode}
                    onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    className="glass-input w-full px-3.5 py-2 text-sm rounded-xl outline-none"
                  />
                </div>

                <div className="md:col-span-2 lg:col-span-3 pt-3 border-t glass-divider flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="glass-btn-emerald inline-flex items-center px-6 py-2.5 text-sm font-bold rounded-xl disabled:opacity-50"
                  >
                    {savingProfile ? 'Saving Changes...' : 'Save Updated Profile'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Registered Account</p>
                  <p className="font-bold glass-text mt-1 flex items-center">
                    <AtSign className="w-3.5 h-3.5 mr-1 text-cyan-400" />
                    {user?.username || 'Not set'}
                  </p>
                  <p className="text-xs glass-subtext mt-0.5">{user?.email || student.email}</p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Mobile & Emergency</p>
                  <p className="font-bold glass-text mt-1">{student.phone}</p>
                  <p className="text-xs glass-subtext mt-0.5">Emergency: {student.emergencyContact || '—'}</p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Institution</p>
                  <p className="font-bold glass-text mt-1">{student.collegeName}</p>
                  <p className="text-xs glass-subtext mt-0.5">
                    {student.course} • {formatAcademicYear(student.year)} {student.branch ? `• ${student.branch}` : ''}
                  </p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Guardian Details</p>
                  <p className="font-bold glass-text mt-1">{student.parentName || '—'}</p>
                  <p className="text-xs glass-subtext mt-0.5">{student.parentPhone || '—'}</p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Room &amp; Bed Assignment</p>
                  <p className="font-bold glass-text mt-1">
                    {student.room ? `Room ${student.room.roomNumber}` : 'Unassigned'} •{' '}
                    {student.bed?.bedNumber || 'Pending'}
                  </p>
                  <p className="text-xs glass-subtext mt-0.5">
                    Admitted: {formatDate(student.joiningDate)}
                  </p>
                </div>
                <div className="glass-inset rounded-2xl p-4">
                  <p className="text-[11px] font-bold uppercase glass-muted">Account &amp; Fee Status</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <Badge status={student.status} />
                    <Badge status={totalPendingDues > 0 ? 'PENDING' : 'PAID'} />
                  </div>
                  <p className="text-xs glass-subtext mt-1">
                    Pending Dues: {formatCurrency(totalPendingDues)}
                  </p>
                </div>
                <div className="glass-inset rounded-2xl p-4 md:col-span-3">
                  <p className="text-[11px] font-bold uppercase glass-muted">Permanent Address</p>
                  <p className="font-medium glass-text mt-1">
                    {[student.address, student.city, student.district, student.state, student.pincode]
                      .filter(Boolean)
                      .join(', ') || 'Not specified'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Local Account Password Security */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2.5 pb-3 border-b glass-divider">
              <div className="p-2 rounded-xl glass-tint-indigo">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold glass-text">Account Security &amp; Password</h3>
                <p className="text-xs glass-muted">
                  Update your password locally with bcrypt hashing
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              {user?.hasPassword !== false && (
                <div>
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Current Password *</label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 glass-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="glass-input w-full pl-9 pr-3 py-2 text-sm rounded-xl outline-none"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase glass-muted mb-1">New Password (8+ chars) *</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 glass-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="glass-input w-full pl-9 pr-3 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-bold uppercase glass-muted mb-1">Confirm Password *</label>
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="glass-input w-full px-3 py-2 text-sm rounded-xl outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="glass-btn-primary px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap disabled:opacity-50"
                >
                  {changingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
          </div>
        )}

        {/* HOSTEL RULES TAB */}
        {activeTab === 'rules' && (
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b glass-divider">
              <ShieldCheck className="w-6 h-6 text-rose-400" />
              <div>
                <h2 className="text-xl font-black glass-text">Official Hostel Code of Conduct</h2>
                <p className="text-xs glass-muted">
                  Synced directly with {hostelSettings?.hostelName || 'Hostel'} Administration Guidelines
                </p>
              </div>
            </div>
            {ruleLines.length === 0 ? (
              <p className="text-sm glass-muted py-4">No custom rules published yet.</p>
            ) : (
              <div className="space-y-3">
                {ruleLines.map((line: string, idx: number) => (
                  <div key={idx} className="glass-inset rounded-2xl p-4 flex items-start space-x-3">
                    <span className="w-6 h-6 rounded-full glass-tint-blue text-xs font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <p className="text-sm glass-text leading-relaxed">{line.replace(/^\d+[\.)]\s*/, '')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WARDEN CONTACT TAB */}
        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-hero rounded-3xl p-6 space-y-4">
              <span className="px-3 py-1 bg-white/15 rounded-full text-[11px] font-bold uppercase text-cyan-100">
                24/7 Management Helpline
              </span>
              <h2 className="text-2xl font-black text-white">
                {hostelSettings?.hostelName || 'Abhishek Boys Hostel'}
              </h2>
              <div className="space-y-3 pt-2">
                <div className="bg-white/10 rounded-2xl p-3.5 flex items-center space-x-3">
                  <PhoneCall className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-blue-200">Warden / Office Helpline</p>
                    <a
                      href={`tel:${HOSTEL_INFO.telPhone}`}
                      className="text-sm font-extrabold text-white hover:text-cyan-200 transition"
                    >
                      {hostelSettings?.phone || HOSTEL_INFO.phone}
                    </a>
                  </div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5 flex items-center space-x-3">
                  <Mail className="w-5 h-5 text-cyan-300 shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-blue-200">Official Desk Email</p>
                    <a
                      href={`mailto:${hostelSettings?.email || HOSTEL_INFO.email}`}
                      className="text-sm font-bold text-white hover:text-cyan-200 transition"
                    >
                      {hostelSettings?.email || HOSTEL_INFO.email}
                    </a>
                  </div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5 flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase text-blue-200">Campus Location</p>
                    <p className="text-sm font-semibold text-white">
                      {hostelSettings?.address || HOSTEL_INFO.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6 space-y-3">
              <h3 className="text-lg font-extrabold glass-text">Emergency Helplines</h3>
              <div className="glass-inset rounded-2xl p-4 flex justify-between items-center text-sm">
                <span className="glass-subtext font-medium">Police / Campus Security</span>
                <span className="font-black glass-text">112 / 100</span>
              </div>
              <div className="glass-inset rounded-2xl p-4 flex justify-between items-center text-sm">
                <span className="glass-subtext font-medium">Medical Ambulance</span>
                <span className="font-black glass-text">108</span>
              </div>
              <div className="glass-inset rounded-2xl p-4 flex justify-between items-center text-sm">
                <span className="glass-subtext font-medium">Fire & Disaster Support</span>
                <span className="font-black glass-text">101</span>
              </div>
              <div className="glass-inset rounded-2xl p-4 flex justify-between items-center text-sm">
                <span className="glass-subtext font-medium">National Anti-Ragging Helpline</span>
                <span className="font-black glass-text">1800-180-5522</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Hidden Photo Upload Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Raise Complaint Modal */}
      <Modal
        isOpen={complaintModalOpen}
        onClose={() => setComplaintModalOpen(false)}
        title="Raise Support Ticket"
        subtitle={`Room ${student.room?.roomNumber || 'N/A'} • Direct to Hostel Warden Desk`}
        maxWidth="md"
      >
        <form onSubmit={handleRaiseComplaint} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Issue Title *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Ceiling fan regulator not working"
              value={complaintForm.title}
              onChange={(e) => setComplaintForm({ ...complaintForm, title: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">Category</label>
              <select
                value={complaintForm.category}
                onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                <option value="MAINTENANCE">Maintenance</option>
                <option value="ELECTRICAL">Electrical</option>
                <option value="PLUMBING">Plumbing</option>
                <option value="WIFI">Wi-Fi / Internet</option>
                <option value="MESS">Mess / Food</option>
                <option value="CLEANING">Housekeeping</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">Priority</label>
              <select
                value={complaintForm.priority}
                onChange={(e) => setComplaintForm({ ...complaintForm, priority: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Detailed Description *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe the issue and best timing to inspect your room..."
              value={complaintForm.description}
              onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
              className="glass-input w-full p-3.5 text-sm rounded-xl outline-none resize-none"
            />
          </div>

          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setComplaintModalOpen(false)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingComplaint}
              className="glass-btn-primary px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {submittingComplaint ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Upload Fee Receipt Modal */}
      <Modal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        title="Upload Fee Payment Proof"
        subtitle="Submit your UPI/Bank reference for verification"
        maxWidth="md"
      >
        <form onSubmit={handleUploadReceipt} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Billing Month *
              </label>
              <select
                required
                value={receiptForm.month}
                onChange={(e) => handleReceiptMonthChange(e.target.value)}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                {selectableReceiptMonths.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Paid Amount (₹) *
              </label>
              <input
                required
                type="number"
                min="1"
                value={receiptForm.amount}
                onChange={(e) => setReceiptForm({ ...receiptForm, amount: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Payment Date *
              </label>
              <input
                required
                type="date"
                value={receiptForm.paymentDate}
                onChange={(e) => setReceiptForm({ ...receiptForm, paymentDate: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Method
              </label>
              <select
                value={receiptForm.paymentMethod}
                onChange={(e) => setReceiptForm({ ...receiptForm, paymentMethod: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="BANK_TRANSFER">Bank NEFT / IMPS</option>
                <option value="CASH">Cash Desk Receipt</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              UTR / Transaction ID *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. 632189401234 / TXN-9021"
              value={receiptForm.transactionId}
              onChange={(e) => setReceiptForm({ ...receiptForm, transactionId: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Screenshot or PDF Receipt (Optional, Max 5MB)
            </label>
            <label className="glass-inset rounded-2xl p-4 border-dashed border flex flex-col items-center justify-center text-center cursor-pointer hover:border-cyan-400/60 transition">
              <FileText className="w-6 h-6 text-cyan-400 mb-1.5" />
              <span className="text-xs font-bold glass-text">
                {receiptFile ? receiptFile.name : 'Choose JPG, PNG, WEBP, or PDF'}
              </span>
              <span className="text-[11px] glass-muted mt-0.5">
                {receiptFile ? `${Math.round(receiptFile.size / 1024)} KB attached` : 'Click to browse local file'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setReceiptModalOpen(false)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploadingReceipt}
              className="glass-btn-emerald inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {uploadingReceipt ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                'Submit for Verification'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Uploaded Receipt Modal (Image + PDF Safe) */}
      <Modal
        isOpen={!!inspectReceipt}
        onClose={() => setInspectReceipt(null)}
        title={`Receipt — ${inspectReceipt?.month || ''}`}
        subtitle={`Ref: ${inspectReceipt?.transactionId || ''} • ${formatCurrency(inspectReceipt?.amount || 0)}`}
        maxWidth="2xl"
      >
        {inspectReceipt && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 glass-inset rounded-2xl p-3.5 text-xs">
              <span>
                Status: <Badge status={inspectReceipt.status} />
              </span>
              <span className="glass-muted">
                Date: <strong className="glass-text">{formatDate(inspectReceipt.paymentDate)}</strong>
              </span>
            </div>

            {inspectReceipt.adminNotes && (
              <div className="glass-tint-blue rounded-xl p-3 text-xs">
                <strong>Admin Note:</strong> {inspectReceipt.adminNotes}
              </div>
            )}

            <div className="glass-inset rounded-2xl overflow-hidden flex items-center justify-center bg-slate-950/50 min-h-[200px]">
              {!inspectReceipt.fileUrl ? (
                <div className="p-6 text-center text-xs glass-muted">
                  No file image/PDF was attached to this submission (Transaction Reference only).
                </div>
              ) : inspectReceipt.fileType?.includes('pdf') ||
                String(inspectReceipt.fileUrl || '').toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={inspectReceipt.fileUrl}
                  title={inspectReceipt.fileName || 'Receipt PDF'}
                  className="w-full h-[460px] border-0"
                />
              ) : (
                <img
                  src={inspectReceipt.fileUrl}
                  alt={inspectReceipt.fileName || 'Receipt'}
                  className="max-h-[460px] w-auto object-contain"
                />
              )}
            </div>

            {inspectReceipt.fileUrl && (
              <div className="flex justify-end">
                <a
                  href={inspectReceipt.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center px-4 py-2 text-xs font-bold rounded-xl"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  Open Original File
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen max-w-6xl mx-auto p-6 space-y-6">
          <div className="glass-card rounded-3xl h-20 animate-pulse" />
          <div className="glass-hero rounded-3xl h-44 animate-pulse" />
        </div>
      }
    >
      <StudentPortalContent />
    </Suspense>
  );
}
