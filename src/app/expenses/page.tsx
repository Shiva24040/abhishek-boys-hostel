'use client';

import React, { useEffect, useState } from 'react';
import {
  ReceiptIndianRupee,
  Plus,
  Trash2,
  Zap,
  Wrench,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Droplets,
  Package,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Loader2,
  User,
} from 'lucide-react';
import Modal from '@/components/common/Modal';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  description: string | null;
  recordedBy: string;
}

const CATEGORIES = [
  'ALL',
  'ELECTRICITY',
  'WATER',
  'MAINTENANCE',
  'GROCERIES',
  'STAFF_SALARY',
  'INTERNET',
  'OTHER',
];

const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'All Expenses',
  ELECTRICITY: 'Electricity',
  WATER: 'Water Supply',
  MAINTENANCE: 'Maintenance',
  GROCERIES: 'Mess & Groceries',
  STAFF_SALARY: 'Staff Salary',
  INTERNET: 'Wi-Fi / Internet',
  OTHER: 'Other',
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [totalAllAmount, setTotalAllAmount] = useState(0);
  const [totalAllCount, setTotalAllCount] = useState(0);
  const [categorySummary, setCategorySummary] = useState<Record<string, number>>({});
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    category: 'MAINTENANCE',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    recordedBy: '',
  });

  useEffect(() => {
    fetchExpenses();
  }, [categoryFilter]);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/expenses?category=${encodeURIComponent(categoryFilter)}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setExpenses(data.expenses || []);
        setFilteredTotal(data.totalAmount || 0);
        setTotalAllAmount(data.totalAllAmount || 0);
        setTotalAllCount(data.totalAllCount || 0);
        setCategorySummary(data.categorySummary || {});
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to load hostel expenses.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while fetching expenses.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusBanner(null);

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setIsModalOpen(false);
        setFormData({
          title: '',
          category: 'MAINTENANCE',
          amount: '',
          date: new Date().toISOString().split('T')[0],
          description: '',
          recordedBy: '',
        });
        setStatusBanner({ type: 'success', text: 'Operational expense recorded in ledger.' });
        await fetchExpenses();
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to save expense.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while saving expense.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expense: ExpenseItem) => {
    if (!confirm(`Delete expense "${expense.title}" (${formatCurrency(expense.amount)})?`)) return;
    setDeletingId(expense.id);
    setStatusBanner(null);

    try {
      const res = await fetch(`/api/expenses?id=${encodeURIComponent(expense.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setStatusBanner({ type: 'success', text: 'Expense entry deleted from ledger.' });
        await fetchExpenses();
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to delete expense.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while deleting expense.' });
    } finally {
      setDeletingId(null);
    }
  };

  const getCategoryMeta = (cat: string) => {
    switch (cat) {
      case 'ELECTRICITY':
        return { tint: 'glass-tint-amber', icon: Zap };
      case 'WATER':
        return { tint: 'glass-tint-blue', icon: Droplets };
      case 'MAINTENANCE':
        return { tint: 'glass-tint-rose', icon: Wrench };
      case 'GROCERIES':
        return { tint: 'glass-tint-emerald', icon: UtensilsCrossed };
      case 'STAFF_SALARY':
        return { tint: 'glass-tint-purple', icon: Wallet };
      case 'INTERNET':
        return { tint: 'glass-tint-indigo', icon: Wifi };
      default:
        return { tint: 'glass-tint-orange', icon: Package };
    }
  };

  const utilitiesSpend = (categorySummary.ELECTRICITY || 0) + (categorySummary.WATER || 0) + (categorySummary.INTERNET || 0);
  const messSpend = categorySummary.GROCERIES || 0;
  const opsSpend = (categorySummary.MAINTENANCE || 0) + (categorySummary.STAFF_SALARY || 0) + (categorySummary.OTHER || 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-amber shadow-lg">
            <ReceiptIndianRupee className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">Hostel Expense Ledger</h1>
            <p className="text-sm glass-muted mt-0.5">
              Track utilities, mess procurement, staff salaries, and maintenance outflows.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="glass-btn-primary inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-2xl"
        >
          <Plus className="w-4 h-4 mr-2" />
          Record Expense
        </button>
      </div>

      {/* Feedback Banner */}
      {statusBanner && (
        <div
          className={`rounded-2xl p-4 flex items-center justify-between border ${
            statusBanner.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <div className="flex items-center space-x-2.5 text-sm font-semibold">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button type="button" onClick={() => setStatusBanner(null)} className="text-xs font-bold px-2 py-1">
            Dismiss
          </button>
        </div>
      )}

      {/* Unfiltered KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider glass-muted">Total Logged Outflow</span>
            <span className="p-2 rounded-xl glass-tint-rose">
              <ReceiptIndianRupee className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black glass-text mt-2">{formatCurrency(totalAllAmount)}</p>
          <p className="text-xs glass-muted mt-1">{totalAllCount} total entries across all categories</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider glass-muted">Mess & Groceries</span>
            <span className="p-2 rounded-xl glass-tint-emerald">
              <UtensilsCrossed className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">{formatCurrency(messSpend)}</p>
          <p className="text-xs glass-muted mt-1">Kitchen supply & rations</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider glass-muted">Utilities & Wi-Fi</span>
            <span className="p-2 rounded-xl glass-tint-amber">
              <Zap className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-amber-400 mt-2">{formatCurrency(utilitiesSpend)}</p>
          <p className="text-xs glass-muted mt-1">Power, water, broadband bills</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider glass-muted">Maintenance & Staff</span>
            <span className="p-2 rounded-xl glass-tint-purple">
              <Wrench className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-purple-400 mt-2">{formatCurrency(opsSpend)}</p>
          <p className="text-xs glass-muted mt-1">Repairs, salaries & misc</p>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="glass-card rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === cat ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              {CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>
        {categoryFilter !== 'ALL' && (
          <div className="glass-tint-blue px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0">
            Filtered Subtotal: {formatCurrency(filteredTotal)}
          </div>
        )}
      </div>

      {/* Expenses Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-blue-400 mx-auto" />
            <p className="text-sm glass-muted mt-2">Loading ledger entries...</p>
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center">
            <ReceiptIndianRupee className="w-12 h-12 glass-muted mx-auto mb-3 opacity-50" />
            <h3 className="text-lg font-bold glass-text">No expenses found in this category</h3>
            <p className="text-sm glass-muted mt-1">Record a new expense or switch back to All Expenses.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-5">Expense Item</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Recorded By</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => {
                  const meta = getCategoryMeta(expense.category);
                  const Icon = meta.icon;
                  return (
                    <tr key={expense.id} className="glass-table-row">
                      <td className="py-4 px-5">
                        <p className="text-sm font-bold glass-text">{expense.title}</p>
                        {expense.description && (
                          <p className="text-xs glass-muted mt-0.5 max-w-md">{expense.description}</p>
                        )}
                      </td>
                      <td className="py-4 px-5">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${meta.tint}`}>
                          <Icon className="w-3.5 h-3.5 mr-1.5" />
                          {CATEGORY_LABELS[expense.category] || expense.category}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs font-medium glass-subtext whitespace-nowrap">
                        <span className="inline-flex items-center">
                          <Calendar className="w-3.5 h-3.5 mr-1.5 glass-muted" />
                          {formatDate(expense.date)}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs font-medium glass-subtext">
                        <span className="inline-flex items-center">
                          <User className="w-3.5 h-3.5 mr-1.5 glass-muted" />
                          {expense.recordedBy}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right text-sm font-extrabold text-rose-400 whitespace-nowrap">
                        -{formatCurrency(expense.amount)}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(expense)}
                          disabled={deletingId === expense.id}
                          className="glass-pill p-2 rounded-xl text-rose-400 hover:bg-rose-500/20 transition-colors disabled:opacity-50"
                          title="Delete Expense"
                        >
                          {deletingId === expense.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Hostel Expense"
        subtitle="Log an operational expenditure into the monthly financial ledger"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Expense Title *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Monthly Commercial Electricity Bill"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Amount (₹) *
              </label>
              <input
                required
                type="number"
                min="1"
                step="0.01"
                placeholder="e.g. 14500"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Expense Date *
              </label>
              <input
                required
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Recorded By (Optional)
              </label>
              <input
                type="text"
                placeholder="Defaults to your logged-in Admin name"
                value={formData.recordedBy}
                onChange={(e) => setFormData({ ...formData, recordedBy: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Description / Bill Reference
            </label>
            <textarea
              rows={3}
              placeholder="Invoice number, vendor details, or work remarks..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none resize-none"
            />
          </div>

          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="glass-pill px-4 py-2 text-sm font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="glass-btn-primary inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Expense'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
