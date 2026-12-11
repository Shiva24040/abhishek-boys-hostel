'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Plus,
  Search,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Megaphone,
  Calendar,
  Sparkles,
  UserCheck,
  Loader2,
  Edit3,
} from 'lucide-react';
import Modal from '@/components/common/Modal';
import Badge from '@/components/common/Badge';
import { formatDateTime } from '@/lib/formatters';

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  isActive: boolean;
  postedBy: string;
  createdAt: string;
}

const CATEGORIES = ['ALL', 'GENERAL', 'FEE', 'MAINTENANCE', 'EVENT', 'RULE'];
const PRIORITIES = ['ALL', 'URGENT', 'IMPORTANT', 'NORMAL'];

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AnnouncementItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AnnouncementItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    priority: 'NORMAL',
    postedBy: '',
    isActive: true,
  });

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/announcements');
      const data = await res.json();
      if (res.ok && data.success) {
        setAnnouncements(data.announcements || []);
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to load announcements.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while fetching announcements.' });
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({ title: '', content: '', category: 'GENERAL', priority: 'NORMAL', postedBy: '', isActive: true });
    setIsModalOpen(true);
  };

  const openEditModal = (item: AnnouncementItem) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      content: item.content,
      category: item.category,
      priority: item.priority,
      postedBy: item.postedBy,
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusBanner(null);

    try {
      const res = await fetch('/api/announcements', {
        method: editingItem ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingItem ? { id: editingItem.id, ...formData } : formData),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setIsModalOpen(false);
        setEditingItem(null);
        setFormData({ title: '', content: '', category: 'GENERAL', priority: 'NORMAL', postedBy: '', isActive: true });
        setStatusBanner({
          type: 'success',
          text: editingItem
            ? 'Announcement updated successfully.'
            : 'Announcement published and resident notifications dispatched.',
        });
        await fetchAnnouncements();
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to save announcement.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while saving announcement.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    setDeletingId(id);
    setStatusBanner(null);

    try {
      const res = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setAnnouncements((prev) => prev.filter((item) => item.id !== id));
        setConfirmDelete(null);
        setStatusBanner({ type: 'success', text: 'Announcement removed successfully.' });
      } else {
        setStatusBanner({ type: 'error', text: data.error || 'Failed to delete announcement.' });
      }
    } catch {
      setStatusBanner({ type: 'error', text: 'Network error while deleting announcement.' });
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL' && a.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.postedBy.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [announcements, categoryFilter, priorityFilter, search]);

  const counts = useMemo(() => {
    return {
      total: announcements.length,
      urgent: announcements.filter((a) => a.priority === 'URGENT').length,
      important: announcements.filter((a) => a.priority === 'IMPORTANT').length,
      normal: announcements.filter((a) => a.priority === 'NORMAL').length,
    };
  }, [announcements]);

  const getCategoryTint = (cat: string) => {
    switch (cat) {
      case 'FEE':
        return 'glass-tint-emerald';
      case 'MAINTENANCE':
        return 'glass-tint-amber';
      case 'EVENT':
        return 'glass-tint-purple';
      case 'RULE':
        return 'glass-tint-rose';
      default:
        return 'glass-tint-blue';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-blue shadow-lg">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">Broadcast Announcements</h1>
            <p className="text-sm glass-muted mt-0.5">
              Publish circulars, hostel advisories, and instant updates to the community feed.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="glass-btn-primary inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-2xl transition-all"
        >
          <Plus className="w-4 h-4 mr-2" />
          Post Announcement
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
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-bold opacity-80 hover:opacity-100 px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider glass-muted">Total Circulars</p>
            <p className="text-2xl font-black glass-text mt-1">{counts.total}</p>
          </div>
          <div className="p-2.5 rounded-xl glass-tint-blue">
            <Bell className="w-5 h-5" />
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider glass-muted">Urgent Alerts</p>
            <p className="text-2xl font-black text-rose-400 mt-1">{counts.urgent}</p>
          </div>
          <div className="p-2.5 rounded-xl glass-tint-rose">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider glass-muted">Important</p>
            <p className="text-2xl font-black text-amber-400 mt-1">{counts.important}</p>
          </div>
          <div className="p-2.5 rounded-xl glass-tint-amber">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider glass-muted">Standard Updates</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">{counts.normal}</p>
          </div>
          <div className="p-2.5 rounded-xl glass-tint-emerald">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 glass-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search announcements by title, details, or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="glass-input w-full pl-10 pr-4 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  priorityFilter === p ? 'glass-pill-active' : 'glass-pill'
                }`}
              >
                {p === 'ALL' ? 'All Priorities' : p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t glass-divider">
          <span className="text-[11px] font-bold uppercase tracking-wider glass-muted mr-1">Category:</span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                categoryFilter === cat ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card rounded-3xl h-44 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <Bell className="w-12 h-12 glass-muted mx-auto mb-3 opacity-50" />
          <h3 className="text-lg font-bold glass-text">No announcements match your filters</h3>
          <p className="text-sm glass-muted mt-1">Try adjusting your filters or publish a new hostel circular.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="glass-card-hover rounded-3xl p-6 flex flex-col justify-between gap-4 relative overflow-hidden"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full ${getCategoryTint(item.category)}`}>
                      {item.category}
                    </span>
                    <Badge status={item.priority} />
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-2 rounded-xl glass-pill text-blue-400 hover:bg-blue-500/20 transition-colors"
                      title="Edit Announcement"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      disabled={deletingId === item.id}
                      className="p-2 rounded-xl glass-pill text-rose-400 hover:bg-rose-500/20 transition-colors disabled:opacity-50"
                      title="Delete Announcement"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-extrabold glass-text mt-3 leading-snug">{item.title}</h3>
                <p className="text-sm glass-subtext mt-2 whitespace-pre-wrap leading-relaxed">{item.content}</p>
              </div>

              <div className="pt-3 border-t glass-divider flex flex-wrap items-center justify-between gap-2 text-xs glass-muted">
                <span className="inline-flex items-center font-semibold">
                  <UserCheck className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />
                  {item.postedBy}
                </span>
                <span className="inline-flex items-center">
                  <Calendar className="w-3.5 h-3.5 mr-1.5" />
                  {formatDateTime(item.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        title={editingItem ? 'Edit Announcement' : 'Post New Announcement'}
        subtitle={
          editingItem
            ? 'Update announcement headline, details, category, or priority'
            : 'Creates an announcement feed entry and triggers a resident notification'
        }
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Headline *
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Monthly Fee Payment Reminder / Maintenance Advisory"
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
                <option value="GENERAL">General</option>
                <option value="FEE">Fee & Billing</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="EVENT">Event / Mess</option>
                <option value="RULE">Hostel Rule</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
                Priority Level
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Announcement Details *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Write the full circular text clearly for residents..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Posted By (Optional)
            </label>
            <input
              type="text"
              placeholder="Defaults to your logged-in Admin/Warden name"
              value={formData.postedBy}
              onChange={(e) => setFormData({ ...formData, postedBy: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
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
                  {editingItem ? 'Saving...' : 'Publishing...'}
                </>
              ) : editingItem ? (
                'Save Changes'
              ) : (
                'Publish Announcement'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Announcement"
        subtitle="This circular will be permanently removed"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs glass-subtext leading-relaxed">
            Are you sure you want to delete <strong className="glass-text">&quot;{confirmDelete?.title}&quot;</strong>?
          </p>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="glass-pill px-4 py-2 text-xs font-bold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!!deletingId}
              className="glass-btn-rose px-4 py-2 text-xs font-bold rounded-xl disabled:opacity-50"
            >
              {deletingId ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
