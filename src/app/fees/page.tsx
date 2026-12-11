'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  Send,
  Check,
  ExternalLink,
  MessageSquare,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  FileDown,
} from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import { formatCurrency, formatDate } from '@/lib/formatters';

function getCurrentMonthLabel() {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const d = new Date();
  return `${names[d.getMonth()]} ${d.getFullYear()}`;
}

export default function FeesPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthLabel());
  const [availableMonths, setAvailableMonths] = useState<string[]>([getCurrentMonthLabel()]);
  const [defaultMonthlyFee, setDefaultMonthlyFee] = useState(5000);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [generating, setGenerating] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerError, setBannerError] = useState('');
  const [modalError, setModalError] = useState('');

  const [payModal, setPayModal] = useState<{ isOpen: boolean; payment: any | null }>({
    isOpen: false,
    payment: null,
  });
  const [reminderModal, setReminderModal] = useState<{ isOpen: boolean; data: any | null }>({
    isOpen: false,
    data: null,
  });
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    amountPaid: '',
    paymentMethod: 'UPI',
    transactionId: '',
    remarks: 'Monthly hostel fee payment',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, [selectedMonth, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchPayments();
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      let url = `/api/payments?month=${encodeURIComponent(selectedMonth)}&status=${statusFilter}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setPayments(data.payments);
        if (data.availableMonths?.length) setAvailableMonths(data.availableMonths);
        if (data.defaultMonthlyFee) setDefaultMonthlyFee(data.defaultMonthlyFee);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBills = async () => {
    const target = selectedMonth === 'ALL' ? getCurrentMonthLabel() : selectedMonth;
    setGenerating(true);
    setBannerMsg('');
    setBannerError('');
    try {
      const res = await fetch('/api/payments/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: target }),
      });
      const data = await res.json();
      if (data.success) {
        setBannerMsg(data.message);
        fetchPayments();
      } else {
        setBannerError(data.error || 'Failed to generate bills');
      }
    } catch {
      setBannerError('Network error generating bills');
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenPay = (payment: any) => {
    setModalError('');
    const due = payment.amount - payment.amountPaid;
    setForm({
      amountPaid: String(due > 0 ? due : payment.amount),
      paymentMethod: 'UPI',
      transactionId: `UPI${Date.now().toString().slice(-8)}`,
      remarks: 'Manual verification settled by admin',
    });
    setPayModal({ isOpen: true, payment });
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal.payment) return;
    setSubmitting(true);
    setModalError('');
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: payModal.payment.id,
          amountPaid: parseFloat(form.amountPaid),
          paymentMethod: form.paymentMethod,
          transactionId: form.transactionId,
          remarks: form.remarks,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPayModal({ isOpen: false, payment: null });
        setBannerMsg(data.message || 'Payment recorded.');
        fetchPayments();
      } else {
        setModalError(data.error || 'Failed to record payment');
      }
    } catch (err) {
      console.error(err);
      setModalError('Network error recording payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReminder = async (payment: any) => {
    try {
      const res = await fetch('/api/payments/remind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: payment.id, channel: 'WHATSAPP' }),
      });
      const data = await res.json();
      if (data.success) {
        setReminderModal({ isOpen: true, data: data.reminder });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const totalExpected = payments.reduce((acc, p) => acc + p.amount, 0);
  const totalCollected = payments.reduce((acc, p) => acc + p.amountPaid, 0);
  const totalPending = Math.max(0, totalExpected - totalCollected);
  const paidCount = payments.filter((p) => p.status === 'PAID').length;
  const overdueCount = payments.filter((p) => p.status === 'OVERDUE').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Monthly Fees & Payments</h1>
          <p className="text-xs glass-muted mt-0.5">
            Default hostel fee: {formatCurrency(defaultMonthlyFee)}/month. Track collections, generate bills, and send reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold glass-muted">Billing Cycle:</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 text-xs font-bold glass-input rounded-xl"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m} {m === getCurrentMonthLabel() ? '(Current)' : ''}
              </option>
            ))}
            <option value="ALL">All Recorded Months</option>
          </select>

          <button
            type="button"
            onClick={handleGenerateBills}
            disabled={generating}
            className="glass-btn-primary inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Syncing...' : 'Sync Cycle Bills'}</span>
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="glass-tint-emerald px-4 py-3 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {bannerError && (
        <div className="glass-tint-rose px-4 py-3 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{bannerError}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold glass-muted uppercase">Expected Total</div>
          <div className="text-2xl font-black glass-text mt-1">{formatCurrency(totalExpected)}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-emerald-400 uppercase">Collected Amount</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{formatCurrency(totalCollected)}</div>
          <div className="text-[10px] glass-muted mt-0.5">{paidCount} residents settled</div>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-amber-400 uppercase">Pending Amount</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{formatCurrency(totalPending)}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-rose-400 uppercase">Overdue Count</div>
          <div className="text-2xl font-black text-rose-400 mt-1">{overdueCount}</div>
          <div className="text-[10px] text-rose-400/80 mt-0.5">Past deadline</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Statuses' },
            { id: 'PAID', label: 'Paid' },
            { id: 'PENDING', label: 'Pending' },
            { id: 'PARTIALLY_PAID', label: 'Partially Paid' },
            { id: 'OVERDUE', label: 'Overdue' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                statusFilter === st.id ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 glass-muted absolute left-3 top-2" />
          <input
            type="text"
            placeholder="Search student or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-60 pl-9 pr-3 py-1.5 text-xs glass-input rounded-xl"
          />
        </div>
      </div>

      {/* Payments Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center glass-muted text-xs">Loading payment records...</div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center glass-muted space-y-2">
            <CreditCard className="w-10 h-10 glass-muted mx-auto mb-2" />
            <p className="font-bold glass-text text-sm">No payment records found</p>
            <p className="text-xs glass-muted">
              Click &quot;Sync Cycle Bills&quot; above to generate invoices for {selectedMonth}, or adjust filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-4">Resident</th>
                  <th className="px-6 py-4">Room & Bed</th>
                  <th className="px-6 py-4">Cycle Month</th>
                  <th className="px-6 py-4">Monthly Fee</th>
                  <th className="px-6 py-4">Paid Amount</th>
                  <th className="px-6 py-4">Due Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const isPaid = p.status === 'PAID';
                  return (
                    <tr key={p.id} className="glass-table-row">
                      <td className="px-6 py-4">
                        <Link
                          href={`/students/${p.studentId}`}
                          className="font-bold glass-text hover:text-blue-400 transition"
                        >
                          {p.studentName}
                        </Link>
                        <div className="text-[11px] glass-muted">{p.studentCode}</div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-semibold glass-subtext">Room {p.roomNumber}</span>
                        <span className="text-[11px] glass-muted block">{p.bedNumber}</span>
                      </td>

                      <td className="px-6 py-4 font-medium glass-text">{p.month}</td>

                      <td className="px-6 py-4 font-bold glass-text">{formatCurrency(p.amount)}</td>

                      <td className="px-6 py-4">
                        <div className="font-bold text-emerald-400">{formatCurrency(p.amountPaid)}</div>
                        {p.paymentMethod && (
                          <div className="text-[10px] glass-muted">via {p.paymentMethod}</div>
                        )}
                      </td>

                      <td className="px-6 py-4 font-medium glass-subtext">{formatDate(p.dueDate)}</td>

                      <td className="px-6 py-4">
                        <Badge status={p.status} />
                      </td>

                      <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                        {!isPaid && (
                          <>
                            <button
                              onClick={() => handleSendReminder(p)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-tint-blue rounded-xl text-xs font-bold hover:opacity-90 transition"
                              title="Send WhatsApp/SMS Reminder"
                            >
                              <Send className="w-3 h-3" />
                              <span>Remind</span>
                            </button>
                            <button
                              onClick={() => handleOpenPay(p)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-btn-emerald rounded-xl text-xs font-bold"
                              title="Record Manual Payment Verification"
                            >
                              <Check className="w-3 h-3" />
                              <span>Verify &amp; Pay</span>
                            </button>
                          </>
                        )}

                        {p.amountPaid > 0 && (
                          <a
                            href={`/api/payments/${p.id}/receipt?download=1`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-pill rounded-xl text-xs font-bold text-cyan-400"
                            title="Download Official Payment Receipt"
                          >
                            <FileDown className="w-3 h-3" />
                            <span>Receipt</span>
                          </a>
                        )}

                        <Link
                          href={`/students/${p.studentId}`}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-pill rounded-xl text-xs font-bold"
                          title="View Complete Payment History"
                        >
                          <span>History</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={payModal.isOpen}
        onClose={() => setPayModal({ isOpen: false, payment: null })}
        title="Record Fee Collection"
        subtitle={`Collect monthly hostel dues for ${payModal.payment?.studentName || ''}`}
      >
        {payModal.payment && (
          <form onSubmit={submitPayment} className="space-y-4">
            {modalError && (
              <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{modalError}</div>
            )}
            <div className="p-3 glass-inset rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="glass-muted">Student Name:</span>
                <span className="font-bold glass-text">{payModal.payment.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Room / Bed:</span>
                <span className="glass-subtext">
                  Room {payModal.payment.roomNumber} ({payModal.payment.bedNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="glass-muted">Month:</span>
                <span className="font-bold glass-text">{payModal.payment.month}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Amount Received (₹) *</label>
              <input
                type="number"
                required
                value={form.amountPaid}
                onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
                className="w-full px-3 py-2 text-sm glass-input rounded-xl font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Payment Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="UPI">UPI (Google Pay, PhonePe, Paytm)</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">
                Transaction / Reference Number
              </label>
              <input
                type="text"
                required
                value={form.transactionId}
                onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Remarks</label>
              <input
                type="text"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3">
              <button
                type="button"
                onClick={() => setPayModal({ isOpen: false, payment: null })}
                className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-bold glass-btn-emerald rounded-xl disabled:opacity-50"
              >
                {submitting ? 'Recording...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reminder Prepared Modal */}
      <Modal
        isOpen={reminderModal.isOpen}
        onClose={() => setReminderModal({ isOpen: false, data: null })}
        title="Fee Reminder Prepared"
        subtitle="Direct WhatsApp Web Link and pre-formatted reminder text ready"
      >
        {reminderModal.data && (
          <div className="space-y-4">
            <div className="p-4 glass-tint-blue rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="glass-muted font-semibold">Student:</span>
                <span className="font-bold glass-text">{reminderModal.data.studentName}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="glass-muted font-semibold">Phone:</span>
                <span className="font-bold glass-text">{reminderModal.data.studentPhone}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="glass-muted font-semibold">Due Amount:</span>
                <span className="font-bold text-rose-400">
                  {formatCurrency(reminderModal.data.dueAmount)}
                </span>
              </div>
            </div>

            <div className="p-3 glass-tint-amber rounded-xl text-xs flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Integration Status: </span>
                <span>{reminderModal.data.gatewayNotice}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Formatted Message Text:</label>
              <textarea
                rows={7}
                readOnly
                value={reminderModal.data.messageText}
                className="w-full text-xs font-mono glass-input p-3 rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(reminderModal.data.messageText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex-1 py-2.5 px-4 glass-pill font-bold rounded-xl text-xs"
              >
                {copied ? '✓ Copied!' : 'Copy Text'}
              </button>
              <a
                href={reminderModal.data.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 glass-btn-emerald font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Send WhatsApp</span>
                <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
