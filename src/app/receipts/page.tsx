'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ReceiptText, Upload, Eye, Download, FileText, CheckCircle2 } from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import { formatCurrency, formatDate } from '@/lib/formatters';

function getRecentMonths() {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const now = new Date();
  const list: string[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    list.push(`${names[d.getMonth()]} ${d.getFullYear()}`);
  }
  return list;
}

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [students, setStudents] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const monthOptions = getRecentMonths();

  const [uploadModal, setUploadModal] = useState(false);
  const [viewModal, setViewModal] = useState<{ isOpen: boolean; receipt: any | null }>({
    isOpen: false,
    receipt: null,
  });

  const [form, setForm] = useState({
    studentId: '',
    month: monthOptions[0],
    amount: '5000',
    paymentMethod: 'UPI',
    transactionId: '',
    paymentDate: new Date().toISOString().split('T')[0],
    file: null as File | null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchReceipts();
    fetchStudents();
  }, [statusFilter]);

  const fetchReceipts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/receipts?status=${statusFilter}`);
      const data = await res.json();
      if (data.success) {
        setReceipts(data.receipts);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/students');
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('studentId', form.studentId);
      formData.append('month', form.month);
      formData.append('amount', form.amount);
      formData.append('paymentMethod', form.paymentMethod);
      formData.append('transactionId', form.transactionId);
      formData.append('paymentDate', form.paymentDate);
      if (form.file) {
        formData.append('file', form.file);
      }

      const res = await fetch('/api/receipts', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setUploadModal(false);
        setForm({
          studentId: '',
          month: monthOptions[0],
          amount: '5000',
          paymentMethod: 'UPI',
          transactionId: '',
          paymentDate: new Date().toISOString().split('T')[0],
          file: null,
        });
        fetchReceipts();
      } else {
        setErrorMsg(data.error || 'Failed to upload receipt');
      }
    } catch {
      setErrorMsg('Error processing receipt upload');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (receiptId: string, action: 'APPROVE' | 'REJECT') => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/receipts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiptId, action }),
      });
      const data = await res.json();
      if (data.success) {
        if (viewModal.isOpen) {
          setViewModal({ isOpen: false, receipt: null });
        }
        fetchReceipts();
      } else {
        setErrorMsg(data.error || 'Failed to update receipt status');
      }
    } catch {
      setErrorMsg('Network error updating receipt status');
    }
  };

  const isPdfDoc = (r: any) =>
    r?.fileType === 'application/pdf' && !r?.fileUrl?.includes('images.unsplash.com');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Payment Receipts</h1>
          <p className="text-xs glass-muted mt-0.5">
            Review uploaded bank/UPI transfer receipts, verify transactions, and approve or reject submissions.
          </p>
        </div>

        <button
          onClick={() => {
            setErrorMsg(null);
            setUploadModal(true);
          }}
          className="glass-btn-primary inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Receipt</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="glass-card flex items-center space-x-2 p-3 rounded-2xl overflow-x-auto">
        {[
          { id: 'ALL', label: 'All Receipts' },
          { id: 'PENDING', label: 'Pending Verification' },
          { id: 'APPROVED', label: 'Approved' },
          { id: 'REJECTED', label: 'Rejected' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              statusFilter === tab.id ? 'glass-pill-active' : 'glass-pill'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Receipts Grid */}
      {loading ? (
        <div className="p-12 text-center glass-muted text-xs">Loading receipts...</div>
      ) : receipts.length === 0 ? (
        <div className="p-12 glass-card rounded-3xl text-center">
          <ReceiptText className="w-10 h-10 glass-muted mx-auto mb-2" />
          <p className="text-sm font-bold glass-text">No receipts found</p>
          <p className="text-xs glass-muted mt-1">Try switching tabs or upload a new payment slip.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {receipts.map((r) => (
            <div
              key={r.id}
              className="glass-card-hover rounded-3xl overflow-hidden flex flex-col justify-between"
            >
              <div className="p-5 border-b glass-divider glass-inset flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold glass-text">{r.studentName}</span>
                  <span className="text-[11px] glass-muted block">
                    Room {r.roomNumber} ({r.bedNumber})
                  </span>
                </div>
                <Badge status={r.status} />
              </div>

              <div className="p-5 space-y-3 flex-1">
                <div
                  onClick={() => setViewModal({ isOpen: true, receipt: r })}
                  className="h-36 glass-inset rounded-2xl overflow-hidden relative cursor-pointer group flex items-center justify-center"
                >
                  {!r.fileUrl ? (
                    <div className="flex flex-col items-center space-y-1 glass-muted px-3 text-center">
                      <FileText className="w-8 h-8 opacity-60" />
                      <span className="text-[11px] font-semibold">Reference Only (No Attachment)</span>
                    </div>
                  ) : isPdfDoc(r) ? (
                    <div className="flex flex-col items-center space-y-1 text-blue-400">
                      <FileText className="w-10 h-10" />
                      <span className="text-[11px] font-bold px-3 truncate max-w-[200px]">{r.fileName}</span>
                    </div>
                  ) : (
                    <img
                      src={r.fileUrl}
                      alt="Receipt Thumbnail"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold space-x-1.5 backdrop-blur-sm">
                    <Eye className="w-4 h-4" />
                    <span>View Full Receipt</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="glass-muted">Month:</span>
                    <span className="font-bold glass-text">{r.month}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="glass-muted">Amount Paid:</span>
                    <span className="font-bold text-emerald-400">{formatCurrency(r.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="glass-muted">Payment Date:</span>
                    <span className="glass-subtext">{formatDate(r.paymentDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="glass-muted">Method:</span>
                    <span className="glass-subtext font-medium">{r.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="glass-muted">Transaction ID:</span>
                    <span className="font-mono text-[11px] glass-inset px-2 py-0.5 rounded glass-subtext truncate max-w-[130px]">
                      {r.transactionId}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 glass-inset border-t glass-divider flex items-center justify-between gap-2">
                <button
                  onClick={() => setViewModal({ isOpen: true, receipt: r })}
                  className="flex-1 py-1.5 px-3 glass-pill font-bold rounded-xl text-xs text-center"
                >
                  Inspect
                </button>

                {r.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(r.id, 'APPROVE')}
                      className="py-1.5 px-3 glass-btn-emerald font-bold rounded-xl text-xs"
                      title="Approve Receipt"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleStatusChange(r.id, 'REJECT')}
                      className="py-1.5 px-3 glass-tint-rose font-bold rounded-xl text-xs hover:opacity-90"
                      title="Reject Receipt"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real Upload Modal */}
      <Modal
        isOpen={uploadModal}
        onClose={() => setUploadModal(false)}
        title="Upload Payment Receipt"
        subtitle="Real file upload supporting PNG, JPG, WEBP, or PDF (Max 5MB)"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          {errorMsg && <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{errorMsg}</div>}

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Select Resident *</label>
            <select
              required
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="">-- Choose Resident --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentId}) - Room {s.roomNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Month *</label>
              <select
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                {monthOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash Deposit</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">
                Transaction / UTR Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 4829103948"
                value={form.transactionId}
                onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Receipt File Upload (Image / PDF)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf"
              onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-4 border-2 border-dashed border-blue-400/40 glass-inset rounded-2xl text-center space-y-2 hover:border-blue-400 transition cursor-pointer"
            >
              {form.file ? (
                <div className="flex items-center justify-center space-x-2 text-emerald-400 text-xs font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="truncate max-w-xs">{form.file.name}</span>
                </div>
              ) : (
                <>
                  <Upload className="w-7 h-7 text-blue-400 mx-auto" />
                  <div className="text-xs font-semibold glass-text">
                    Click to select payment screenshot or PDF
                  </div>
                  <p className="text-[10px] glass-muted">Supported: JPG, PNG, WEBP, PDF up to 5MB</p>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setUploadModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !form.studentId || !form.transactionId}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Uploading...' : 'Submit Receipt'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Receipt Modal */}
      <Modal
        isOpen={viewModal.isOpen}
        onClose={() => setViewModal({ isOpen: false, receipt: null })}
        title="Payment Receipt Verification"
        subtitle={viewModal.receipt?.fileName}
      >
        {viewModal.receipt && (
          <div className="space-y-4">
            <div className="p-4 glass-inset rounded-2xl text-xs space-y-2">
              <div className="flex justify-between">
                <span className="glass-muted">Student:</span>
                <span className="font-bold glass-text">{viewModal.receipt.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Room & Bed:</span>
                <span className="glass-subtext">
                  Room {viewModal.receipt.roomNumber} ({viewModal.receipt.bedNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Amount Paid:</span>
                <span className="font-bold text-emerald-400">{formatCurrency(viewModal.receipt.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Transaction ID:</span>
                <span className="font-mono glass-text">{viewModal.receipt.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Verification Status:</span>
                <Badge status={viewModal.receipt.status} size="sm" />
              </div>
            </div>

            <div className="glass-inset rounded-2xl p-4 flex flex-col items-center">
              {!viewModal.receipt.fileUrl ? (
                <div className="py-6 text-center space-y-1 text-xs glass-muted">
                  <FileText className="w-10 h-10 mx-auto opacity-50" />
                  <p>No image/PDF attachment uploaded (UTR/Transaction Reference submission only).</p>
                </div>
              ) : isPdfDoc(viewModal.receipt) ? (
                <div className="py-6 text-center space-y-2">
                  <FileText className="w-12 h-12 text-blue-400 mx-auto" />
                  <p className="text-xs font-bold glass-text">{viewModal.receipt.fileName}</p>
                  <a
                    href={viewModal.receipt.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block px-4 py-1.5 glass-btn-primary rounded-xl text-xs font-bold"
                  >
                    Open PDF Document
                  </a>
                </div>
              ) : (
                <img
                  src={viewModal.receipt.fileUrl}
                  alt="Receipt Image"
                  className="max-h-72 object-contain rounded-xl border border-white/20"
                />
              )}
              <span className="text-[11px] glass-muted mt-2">
                File format: {viewModal.receipt.fileType} • Size: ~{(viewModal.receipt.fileSize / 1024).toFixed(0)} KB
              </span>
            </div>

            <div className="flex items-center justify-between pt-2">
              {viewModal.receipt.fileUrl ? (
                <a
                  href={viewModal.receipt.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center space-x-1.5 px-4 py-2 glass-pill rounded-xl text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              ) : (
                <span />
              )}

              {viewModal.receipt.status === 'PENDING' ? (
                <div className="space-x-2">
                  <button
                    onClick={() => handleStatusChange(viewModal.receipt.id, 'REJECT')}
                    className="px-4 py-2 glass-tint-rose font-bold rounded-xl text-xs hover:opacity-90"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleStatusChange(viewModal.receipt.id, 'APPROVE')}
                    className="px-5 py-2 glass-btn-emerald font-bold rounded-xl text-xs"
                  >
                    Approve Receipt
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setViewModal({ isOpen: false, receipt: null })}
                  className="px-4 py-2 glass-pill font-bold rounded-xl text-xs"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
