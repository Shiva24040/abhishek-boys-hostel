'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Phone,
  Mail,
  Building,
  CreditCard,
  Receipt,
  AlertCircle,
  FileText,
  CheckCircle2,
  LogOut,
  PlusCircle,
  Eye,
  Edit,
  Trash2,
  Download,
  Camera,
  Loader2,
} from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import AdminStudentEditModal from '@/components/admin/AdminStudentEditModal';
import { formatCurrency, formatDate } from '@/lib/formatters';

function getCurrentMonthLabel() {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const d = new Date();
  return `${names[d.getMonth()]} ${d.getFullYear()}`;
}

export default function StudentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState('');
  const [activeTab, setActiveTab] = useState<'PAYMENTS' | 'RECEIPTS' | 'COMPLAINTS' | 'DOCS'>('PAYMENTS');
  const [availableBeds, setAvailableBeds] = useState<any[]>([]);

  const headerPhotoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [payModal, setPayModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  const [paymentForm, setPaymentForm] = useState({
    month: getCurrentMonthLabel(),
    amountPaid: '5000',
    paymentMethod: 'UPI',
    transactionId: '',
    remarks: 'Fee payment via UPI',
  });

  const [checkoutForm, setCheckoutForm] = useState({
    checkoutDate: new Date().toISOString().split('T')[0],
    remarks: 'Hostel checkout completed',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchStudentDetail();
      fetchAvailableBeds();
    }
  }, [id]);

  const fetchStudentDetail = async () => {
    setLoading(true);
    setNotFoundError('');
    try {
      const res = await fetch(`/api/students/${id}`);
      const data = await res.json();
      if (data.success && data.student) {
        setStudent(data.student);
        setPaymentForm((prev) => ({
          ...prev,
          amountPaid: String(data.student.monthlyFee || 5000),
          transactionId: `UPI${Date.now().toString().slice(-8)}`,
        }));
      } else {
        setNotFoundError(data.error || 'Resident profile not found.');
      }
    } catch {
      setNotFoundError('Failed to fetch resident profile.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableBeds = async () => {
    try {
      const res = await fetch('/api/rooms');
      const data = await res.json();
      if (data.success) {
        const list: any[] = [];
        data.rooms.forEach((r: any) => {
          r.beds.forEach((b: any) => {
            if (!b.isOccupied) {
              list.push({
                bedId: b.id,
                bedNumber: b.bedNumber,
                roomNumber: r.roomNumber,
                floor: r.floor,
              });
            }
          });
        });
        setAvailableBeds(list);
      }
    } catch {}
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: id,
          month: paymentForm.month,
          amountPaid: parseFloat(paymentForm.amountPaid),
          paymentMethod: paymentForm.paymentMethod,
          transactionId: paymentForm.transactionId,
          remarks: paymentForm.remarks,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPayModal(false);
        setActionFeedback({ type: 'success', text: data.message || 'Payment recorded.' });
        fetchStudentDetail();
      } else {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to record payment' });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Failed to record payment' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHeaderPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setActionFeedback(null);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await fetch(`/api/students/${id}/photo`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      const uploadedUrl = data.profilePhoto || data.photoUrl;
      if (res.ok && data.success && uploadedUrl) {
        setStudent((prev: any) => (prev ? { ...prev, profilePhoto: uploadedUrl } : prev));
        setActionFeedback({ type: 'success', text: 'Student profile photo updated.' });
      } else {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to upload student photo.' });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error while uploading student photo.' });
    } finally {
      setUploadingPhoto(false);
      if (headerPhotoInputRef.current) headerPhotoInputRef.current.value = '';
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/students/${id}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutForm),
      });
      const data = await res.json();
      if (data.success) {
        setCheckoutModal(false);
        setActionFeedback({ type: 'success', text: data.message || 'Resident checked out.' });
        fetchStudentDetail();
        fetchAvailableBeds();
      } else {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to checkout' });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Failed to checkout' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async () => {
    setSubmitting(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        router.push('/students');
      } else {
        setDeleteConfirmModal(false);
        setActionFeedback({ type: 'error', text: data.error || 'Failed to delete student' });
      }
    } catch {
      setDeleteConfirmModal(false);
      setActionFeedback({ type: 'error', text: 'Failed to delete student' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs glass-muted font-semibold">Loading student profile...</p>
      </div>
    );
  }

  if (notFoundError || !student) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
        <p className="text-sm font-bold glass-text">{notFoundError || 'Student not found'}</p>
        <Link href="/students" className="inline-flex items-center space-x-1.5 glass-btn-primary px-4 py-2 rounded-xl text-xs font-bold">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Residents</span>
        </Link>
      </div>
    );
  }

  const monthOptions = Array.from(
    new Set([
      getCurrentMonthLabel(),
      'December 2026',
      'November 2026',
      'October 2026',
      'September 2026',
      'August 2026',
      ...(student.payments?.map((p: any) => p.month) || []),
    ])
  );

  const isPdfReceipt = (r: any) =>
    r?.fileType === 'application/pdf' ||
    (r?.fileUrl?.toLowerCase().endsWith('.pdf') && !r?.fileUrl?.includes('images.unsplash.com'));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/students"
          className="inline-flex items-center space-x-1.5 text-xs font-bold glass-muted hover:text-blue-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Residents</span>
        </Link>
      </div>

      {actionFeedback && (
        <div
          className={`rounded-2xl p-4 text-xs font-bold flex items-center justify-between ${
            actionFeedback.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button type="button" onClick={() => setActionFeedback(null)} className="underline ml-3">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Student Header Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center space-x-5">
            <div className="relative shrink-0">
              <img
                src={
                  student.profilePhoto ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250'
                }
                alt={student.fullName}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white/25 shadow-lg"
              />
              <input
                ref={headerPhotoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleHeaderPhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => headerPhotoInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white border border-white/40 shadow-lg transition disabled:opacity-60"
                title="Upload Student Profile Photo"
              >
                {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black glass-text">{student.fullName}</h1>
                <Badge status={student.status} size="md" />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs glass-muted mt-2">
                <span className="font-mono glass-inset px-2 py-0.5 rounded font-bold glass-text">
                  {student.studentId}
                </span>
                <span className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{student.phone}</span>
                </span>
                {student.email && (
                  <span className="flex items-center space-x-1">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{student.email}</span>
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {student.room ? (
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 glass-tint-blue rounded-xl text-xs font-bold">
                    <Building className="w-3.5 h-3.5" />
                    <span>
                      Room {student.room.roomNumber} • {student.bed?.bedNumber}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center px-3 py-1 glass-inset rounded-xl text-xs font-semibold glass-muted">
                    No bed currently assigned
                  </div>
                )}
                <span className="text-xs glass-muted">Joined: {formatDate(student.joiningDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPayModal(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 glass-btn-emerald rounded-xl text-xs font-bold"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Fee</span>
            </button>

            <button
              onClick={() => setEditModal(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 glass-pill rounded-xl text-xs font-bold"
            >
              <Edit className="w-4 h-4" />
              <span>Edit Profile &amp; Photo</span>
            </button>

            {student.status !== 'LEFT' && (
              <button
                onClick={() => setCheckoutModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 glass-tint-rose rounded-xl text-xs font-bold hover:opacity-90"
              >
                <LogOut className="w-4 h-4" />
                <span>Check-Out</span>
              </button>
            )}

            <button
              onClick={() => setDeleteConfirmModal(true)}
              className="p-2.5 glass-tint-rose rounded-xl hover:opacity-90"
              title="Delete Resident Record"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t glass-divider text-xs">
          <div className="p-3.5 glass-inset rounded-2xl">
            <span className="text-[11px] font-bold glass-muted uppercase tracking-wider block">
              Academic Details
            </span>
            <span className="font-bold glass-text mt-1 block">{student.collegeName}</span>
            <span className="glass-muted">
              {student.course} ({student.year})
            </span>
          </div>

          <div className="p-3.5 glass-inset rounded-2xl">
            <span className="text-[11px] font-bold glass-muted uppercase tracking-wider block">
              Parent & Guardian
            </span>
            <span className="font-bold glass-text mt-1 block">{student.parentName}</span>
            <span className="glass-muted">{student.parentPhone}</span>
          </div>

          <div className="p-3.5 glass-inset rounded-2xl">
            <span className="text-[11px] font-bold glass-muted uppercase tracking-wider block">
              Fee & Deposit
            </span>
            <span className="font-bold glass-text mt-1 block">
              Monthly: {formatCurrency(student.monthlyFee)}
            </span>
            <span className="glass-muted">
              Deposit: {formatCurrency(student.securityDeposit)} (Refundable)
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b glass-divider overflow-x-auto pb-1">
        {[
          { id: 'PAYMENTS', label: `Payment History (${student.payments?.length || 0})`, icon: CreditCard },
          { id: 'RECEIPTS', label: `Receipts (${student.receipts?.length || 0})`, icon: Receipt },
          { id: 'COMPLAINTS', label: `Complaints (${student.complaints?.length || 0})`, icon: AlertCircle },
          { id: 'DOCS', label: 'Documents & Info', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-4 text-xs font-bold rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                active ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content: Payments */}
      {activeTab === 'PAYMENTS' && (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="p-4 sm:p-6 border-b glass-divider glass-inset flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold glass-text">Monthly Fee Ledger</h3>
              <p className="text-xs glass-muted">All historical billing and payment records</p>
            </div>
            <button
              onClick={() => setPayModal(true)}
              className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center space-x-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Month</th>
                  <th className="px-6 py-3.5">Fee Amount</th>
                  <th className="px-6 py-3.5">Paid Amount</th>
                  <th className="px-6 py-3.5">Due Date</th>
                  <th className="px-6 py-3.5">Payment Date</th>
                  <th className="px-6 py-3.5">Method & Txn</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {student.payments?.map((p: any) => (
                  <tr key={p.id} className="glass-table-row">
                    <td className="px-6 py-4 font-bold glass-text">{p.month}</td>
                    <td className="px-6 py-4 font-bold glass-subtext">{formatCurrency(p.amount)}</td>
                    <td className="px-6 py-4 font-bold text-emerald-400">{formatCurrency(p.amountPaid)}</td>
                    <td className="px-6 py-4 glass-muted">{formatDate(p.dueDate)}</td>
                    <td className="px-6 py-4 glass-subtext font-medium">{formatDate(p.paymentDate)}</td>
                    <td className="px-6 py-4">
                      {p.paymentMethod ? (
                        <div>
                          <span className="font-semibold glass-subtext">{p.paymentMethod}</span>
                          <span className="text-[10px] glass-muted block font-mono">
                            {p.transactionId || '—'}
                          </span>
                        </div>
                      ) : (
                        <span className="glass-muted">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      {p.amountPaid > 0 && (
                        <a
                          href={`/api/payments/${p.id}/receipt?download=1`}
                          className="inline-flex items-center space-x-1 text-emerald-400 hover:text-emerald-300 font-bold"
                          title="Download Official Receipt"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </a>
                      )}
                      {p.receipt && (
                        <button
                          onClick={() => setSelectedReceipt(p.receipt)}
                          className="inline-flex items-center space-x-1 text-blue-400 hover:text-blue-300 font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Proof</span>
                        </button>
                      )}
                      {!p.receipt && p.amountPaid <= 0 && <span className="glass-muted text-[11px]">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Receipts */}
      {activeTab === 'RECEIPTS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {student.receipts?.length === 0 ? (
            <div className="col-span-full p-12 glass-card rounded-3xl text-center glass-muted text-xs">
              No payment receipts uploaded yet.
            </div>
          ) : (
            student.receipts.map((r: any) => (
              <div key={r.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold glass-text">{r.month}</span>
                  <Badge status={r.status} size="sm" />
                </div>

                <div className="p-3 glass-inset rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="glass-muted">Amount:</span>
                    <span className="font-bold text-emerald-400">{formatCurrency(r.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="glass-muted">Method:</span>
                    <span className="font-medium glass-subtext">{r.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="glass-muted">Txn ID:</span>
                    <span className="font-mono glass-subtext">{r.transactionId}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] glass-muted">{formatDate(r.paymentDate)}</span>
                  <button
                    onClick={() => setSelectedReceipt(r)}
                    className="inline-flex items-center space-x-1 px-3 py-1 glass-tint-blue rounded-lg text-xs font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Receipt</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Content: Complaints */}
      {activeTab === 'COMPLAINTS' && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold glass-text">Complaints Logged by Resident</h3>

          {student.complaints?.length === 0 ? (
            <div className="p-8 text-center glass-muted text-xs">No complaints filed by this resident.</div>
          ) : (
            <div className="space-y-3">
              {student.complaints.map((c: any) => (
                <div key={c.id} className="p-4 rounded-2xl glass-inset space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold glass-text">{c.title}</span>
                    <Badge status={c.status} />
                  </div>
                  <p className="text-xs glass-subtext">{c.description}</p>
                  <div className="text-[10px] glass-muted flex items-center justify-between pt-1">
                    <span>Filed on {formatDate(c.createdAt)}</span>
                    {c.resolutionNotes && (
                      <span className="text-emerald-400 font-medium">Notes: {c.resolutionNotes}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Documents & Info */}
      {activeTab === 'DOCS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold glass-text">Identity & Residence Proof</h3>
            <div className="p-4 glass-inset rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold glass-text block">
                  {student.idProofType || 'Aadhaar Card'}
                </span>
                <span className="text-[11px] glass-muted">Primary identity type on admission record</span>
              </div>
              <span className="text-xs font-bold glass-tint-emerald px-2.5 py-1 rounded-full">On File</span>
            </div>

            {student.documents && student.documents.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold glass-subtext">Uploaded Documents</div>
                {student.documents.map((doc: any) => (
                  <a
                    key={doc.id}
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 glass-inset rounded-xl text-xs hover:border-blue-400/50 transition"
                  >
                    <span className="font-semibold glass-text">{doc.title}</span>
                    <span className="text-[11px] text-blue-400">{doc.docType}</span>
                  </a>
                ))}
              </div>
            )}

            <div className="text-xs space-y-1">
              <span className="font-bold block glass-subtext">Permanent Address:</span>
              <p className="p-3 glass-inset rounded-xl glass-subtext">
                {student.address || 'Knowledge Park III, Greater Noida'}
              </p>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold glass-text">Hostel Rules Agreement</h3>
            <p className="text-xs glass-subtext leading-relaxed">
              Signed hostel undertaking agreeing to adhere to gate timings (10:00 PM), zero-tolerance anti-ragging policy, clean maintenance of hostel fixtures, and prompt monthly fee settlement.
            </p>
            <div className="p-3 glass-tint-emerald rounded-xl text-xs font-medium flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Signed undertaking received at admission</span>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        isOpen={payModal}
        onClose={() => setPayModal(false)}
        title="Record Fee Payment"
        subtitle={`Collect monthly fee for ${student.fullName}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Billing Month</label>
            <select
              value={paymentForm.month}
              onChange={(e) => setPaymentForm({ ...paymentForm, month: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl font-medium"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Amount Collected (₹) *</label>
            <input
              type="number"
              required
              value={paymentForm.amountPaid}
              onChange={(e) => setPaymentForm({ ...paymentForm, amountPaid: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Payment Method</label>
            <select
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="UPI">UPI (Google Pay, PhonePe, Paytm)</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Transaction / Reference Number
            </label>
            <input
              type="text"
              value={paymentForm.transactionId}
              onChange={(e) => setPaymentForm({ ...paymentForm, transactionId: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Remarks</label>
            <input
              type="text"
              value={paymentForm.remarks}
              onChange={(e) => setPaymentForm({ ...paymentForm, remarks: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setPayModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-emerald rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Resident & Bed Modal */}
      <AdminStudentEditModal
        isOpen={editModal}
        onClose={() => setEditModal(false)}
        student={student}
        availableBeds={availableBeds}
        onSaved={(updated, message) => {
          if (updated?.profilePhoto !== undefined) {
            setStudent((prev: any) => (prev ? { ...prev, profilePhoto: updated.profilePhoto } : prev));
          }
          if (message) {
            setActionFeedback({ type: 'success', text: message });
            fetchStudentDetail();
            fetchAvailableBeds();
          }
        }}
      />

      {/* Receipt View Modal */}
      <Modal
        isOpen={!!selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        title="Payment Receipt Details"
        subtitle={selectedReceipt?.fileName}
      >
        {selectedReceipt && (
          <div className="space-y-4">
            <div className="p-4 glass-inset rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="glass-muted">Billing Month:</span>
                <span className="font-bold glass-text">{selectedReceipt.month}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Amount Paid:</span>
                <span className="font-bold text-emerald-400">{formatCurrency(selectedReceipt.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Payment Date:</span>
                <span className="font-medium glass-subtext">{formatDate(selectedReceipt.paymentDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Transaction ID:</span>
                <span className="font-mono glass-text">{selectedReceipt.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Status:</span>
                <Badge status={selectedReceipt.status} size="sm" />
              </div>
            </div>

            <div className="glass-inset rounded-2xl overflow-hidden p-4 flex flex-col items-center justify-center">
              {isPdfReceipt(selectedReceipt) ? (
                <div className="text-center py-4 space-y-2">
                  <FileText className="w-10 h-10 text-blue-400 mx-auto" />
                  <p className="text-xs font-bold glass-text">{selectedReceipt.fileName}</p>
                  <a
                    href={selectedReceipt.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block px-4 py-1.5 glass-btn-primary rounded-xl text-xs font-bold"
                  >
                    Open PDF Receipt
                  </a>
                </div>
              ) : (
                <img
                  src={selectedReceipt.fileUrl}
                  alt="Receipt Proof"
                  className="max-h-56 object-contain rounded-xl"
                />
              )}
              <span className="text-[11px] glass-muted mt-2">
                Official E-Receipt • Abhishek Boys Hostel
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 glass-pill font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Checkout Modal */}
      <Modal
        isOpen={checkoutModal}
        onClose={() => setCheckoutModal(false)}
        title="Check-Out Resident"
        subtitle={`Process check-out for ${student.fullName}`}
      >
        <form onSubmit={handleCheckout} className="space-y-4">
          <div className="p-3 glass-tint-rose text-xs rounded-xl">
            Confirming this will vacate {student.bed?.bedNumber || 'assigned bed'} in Room{' '}
            {student.room?.roomNumber || '—'}, making it available for other applicants.
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Departure Date</label>
            <input
              type="date"
              required
              value={checkoutForm.checkoutDate}
              onChange={(e) => setCheckoutForm({ ...checkoutForm, checkoutDate: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Remarks</label>
            <textarea
              rows={2}
              value={checkoutForm.remarks}
              onChange={(e) => setCheckoutForm({ ...checkoutForm, remarks: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setCheckoutModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-rose rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Checking out...' : 'Confirm Check-Out'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Resident Confirmation Modal */}
      <Modal
        isOpen={deleteConfirmModal}
        onClose={() => setDeleteConfirmModal(false)}
        title="Delete Resident Record"
        subtitle={student.fullName}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs glass-subtext leading-relaxed">
            Permanently delete <strong className="glass-text">{student.fullName}</strong> ({student.studentId})? This will release any assigned bed, deactivate their login account, and remove their ledger records. Consider using Check-Out instead to preserve financial history.
          </p>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteConfirmModal(false)}
              className="glass-pill px-4 py-2 text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteStudent}
              disabled={submitting}
              className="glass-btn-rose px-4 py-2 text-xs font-bold rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
