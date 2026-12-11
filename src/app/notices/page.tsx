'use client';

import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  PlusCircle,
  Search,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Trash2,
  Edit2,
  ExternalLink,
  ShieldAlert,
  Send,
} from 'lucide-react';
import Modal from '@/components/common/Modal';
import { formatDate } from '@/lib/formatters';

interface HostelNoticeItem {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  publishedAt: string;
  expiresAt: string | null;
  attachmentUrl: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<HostelNoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeNotice, setActiveNotice] = useState<HostelNoticeItem | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'GENERAL',
    priority: 'NORMAL' as 'NORMAL' | 'IMPORTANT' | 'URGENT',
    publishedAt: new Date().toISOString().split('T')[0],
    expiresAt: '',
    attachmentUrl: '',
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notices?all=true');
      const data = await res.json();
      if (data.success) {
        setNotices(data.notices || []);
      }
    } catch (e) {
      console.error('Failed to load notices:', e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'GENERAL',
      priority: 'NORMAL',
      publishedAt: new Date().toISOString().split('T')[0],
      expiresAt: '',
      attachmentUrl: '',
      isActive: true,
    });
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({
          type: 'success',
          text:
            formData.priority !== 'NORMAL'
              ? 'Notice posted successfully and resident notification alert broadcasted!'
              : 'Notice published successfully!',
        });
        setCreateModalOpen(false);
        resetForm();
        fetchNotices();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to create notice.' });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error creating notice.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNotice) return;
    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/notices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeNotice.id,
          ...formData,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ type: 'success', text: 'Notice updated successfully!' });
        setEditModalOpen(false);
        setActiveNotice(null);
        resetForm();
        fetchNotices();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to update notice.' });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error updating notice.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteNotice = async () => {
    if (!confirmDeleteId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/notices?id=${confirmDeleteId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setConfirmDeleteId(null);
        setStatusMessage({ type: 'success', text: 'Notice deleted successfully.' });
        fetchNotices();
      } else {
        setConfirmDeleteId(null);
        setStatusMessage({ type: 'error', text: data.error || 'Failed to delete notice' });
      }
    } catch {
      setConfirmDeleteId(null);
      setStatusMessage({ type: 'error', text: 'Error deleting notice' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (notice: HostelNoticeItem) => {
    try {
      const res = await fetch('/api/notices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: notice.id,
          isActive: !notice.isActive,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchNotices();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openEditModal = (notice: HostelNoticeItem) => {
    setActiveNotice(notice);
    setFormData({
      title: notice.title,
      description: notice.description,
      category: notice.category,
      priority: notice.priority,
      publishedAt: notice.publishedAt ? new Date(notice.publishedAt).toISOString().split('T')[0] : '',
      expiresAt: notice.expiresAt ? new Date(notice.expiresAt).toISOString().split('T')[0] : '',
      attachmentUrl: notice.attachmentUrl || '',
      isActive: notice.isActive,
    });
    setEditModalOpen(true);
  };

  const filteredNotices = notices.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || n.category === categoryFilter;
    const matchesPriority = priorityFilter === 'ALL' || n.priority === priorityFilter;
    return matchesSearch && matchesCategory && matchesPriority;
  });

  const NoticeFormFields = () => (
    <>
      <div>
        <label className="block font-bold glass-subtext mb-1">
          Notice Title <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          required
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g. Monthly Hostel Fee Payment Reminder"
          className="w-full px-3.5 py-2.5 glass-input rounded-xl font-semibold"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold glass-subtext mb-1">Category</label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="w-full px-3.5 py-2.5 glass-input rounded-xl font-medium"
          >
            <option value="GENERAL">General Notice</option>
            <option value="FEE_REMINDER">Fee & Billing</option>
            <option value="MAINTENANCE">Maintenance / Repairs</option>
            <option value="MESS">Mess / Food Service</option>
            <option value="RULES">Hostel Rules</option>
            <option value="HOLIDAY">Holiday</option>
            <option value="MEETING">Meeting</option>
            <option value="EMERGENCY">Emergency / Alert</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="block font-bold glass-subtext mb-1">Priority</label>
          <select
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
            className="w-full px-3.5 py-2.5 glass-input rounded-xl font-bold"
          >
            <option value="NORMAL">Normal</option>
            <option value="IMPORTANT">Important (Sends Alert)</option>
            <option value="URGENT">Urgent (High Priority)</option>
          </select>
        </div>
      </div>

      {formData.priority !== 'NORMAL' && (
        <div className="p-3 glass-tint-amber rounded-xl text-[11px] flex items-start space-x-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Automated Notification: </span>
            Since priority is set to {formData.priority}, a notification will be dispatched to student residents.
          </div>
        </div>
      )}

      <div>
        <label className="block font-bold glass-subtext mb-1">
          Notice Description / Content <span className="text-rose-400">*</span>
        </label>
        <textarea
          rows={4}
          required
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Write the full message details for the hostel residents..."
          className="w-full px-3.5 py-2.5 glass-input rounded-xl leading-relaxed"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-bold glass-subtext mb-1">Publish Date</label>
          <input
            type="date"
            value={formData.publishedAt}
            onChange={(e) => setFormData({ ...formData, publishedAt: e.target.value })}
            className="w-full px-3.5 py-2.5 glass-input rounded-xl"
          />
        </div>

        <div>
          <label className="block font-bold glass-subtext mb-1">Expiry Date (Optional)</label>
          <input
            type="date"
            value={formData.expiresAt}
            onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
            className="w-full px-3.5 py-2.5 glass-input rounded-xl"
          />
        </div>
      </div>

      <div>
        <label className="block font-bold glass-subtext mb-1">Attachment Link (Optional)</label>
        <input
          type="url"
          value={formData.attachmentUrl}
          onChange={(e) => setFormData({ ...formData, attachmentUrl: e.target.value })}
          placeholder="https://example.com/hostel-menu.pdf"
          className="w-full px-3.5 py-2.5 glass-input rounded-xl"
        />
      </div>

      <div>
        <label className="flex items-center space-x-2.5 cursor-pointer p-3 glass-inset rounded-xl">
          <input
            type="checkbox"
            checked={formData.isActive}
            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            className="w-4 h-4 text-blue-500 rounded"
          />
          <span className="font-bold glass-text">Notice is Active / Visible to Students</span>
        </label>
      </div>
    </>
  );

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full glass-tint-blue text-xs font-semibold mb-1.5">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Hostel Bulletin & Notice Board</span>
          </div>
          <h1 className="text-2xl font-black glass-text">Hostel Notices & Announcements</h1>
          <p className="text-xs glass-muted mt-0.5">
            Broadcast official hostel rules, mess schedules, fee deadlines, and emergency alerts to residents.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setCreateModalOpen(true);
          }}
          className="glass-btn-primary flex items-center justify-center space-x-2 px-4 py-2.5 text-xs font-bold rounded-2xl"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post New Notice</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`flex items-center space-x-2 px-4 py-3 rounded-2xl text-xs font-bold animate-in fade-in ${
            statusMessage.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 glass-muted absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search notices by keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 glass-input rounded-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 glass-input rounded-xl font-medium"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL">General</option>
            <option value="FEE_REMINDER">Fee Updates</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="MESS">Mess & Food</option>
            <option value="RULES">Hostel Rules</option>
            <option value="EMERGENCY">Emergency</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 glass-input rounded-xl font-medium"
          >
            <option value="ALL">All Priorities</option>
            <option value="NORMAL">Normal</option>
            <option value="IMPORTANT">Important</option>
            <option value="URGENT">Urgent Alert</option>
          </select>

          <span className="glass-muted text-xs px-1">
            {filteredNotices.length} {filteredNotices.length === 1 ? 'Notice' : 'Notices'}
          </span>
        </div>
      </div>

      {/* Notices List */}
      {loading ? (
        <div className="p-16 text-center glass-muted text-xs">Loading notices...</div>
      ) : filteredNotices.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center glass-muted">
          <Megaphone className="w-12 h-12 glass-muted mx-auto mb-3" />
          <h3 className="font-bold glass-text text-sm">No notices match your criteria</h3>
          <p className="text-xs glass-muted mt-1">Post a new bulletin or adjust search/filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotices.map((n) => {
            const isUrgent = n.priority === 'URGENT';
            const isImportant = n.priority === 'IMPORTANT';
            const isExpired = n.expiresAt && new Date(n.expiresAt) < new Date();

            return (
              <div
                key={n.id}
                className={`glass-card-hover rounded-3xl p-5 flex flex-col justify-between space-y-4 ${
                  !n.isActive
                    ? 'opacity-65'
                    : isUrgent
                    ? 'border-rose-400/40'
                    : isImportant
                    ? 'border-amber-400/40'
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          isUrgent
                            ? 'bg-rose-600 text-white animate-pulse'
                            : isImportant
                            ? 'bg-amber-500 text-white'
                            : 'glass-tint-blue'
                        }`}
                      >
                        {n.priority}
                      </span>

                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full glass-pill">
                        {n.category}
                      </span>

                      {isExpired && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full glass-inset glass-muted">
                          EXPIRED
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggleActive(n)}
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full transition ${
                        n.isActive ? 'glass-tint-emerald' : 'glass-pill'
                      }`}
                      title="Click to toggle publish status"
                    >
                      {n.isActive ? 'PUBLISHED' : 'DRAFT / HIDDEN'}
                    </button>
                  </div>

                  <h3 className="font-extrabold glass-text text-sm leading-snug">{n.title}</h3>
                  <p className="text-xs glass-subtext mt-2 leading-relaxed whitespace-pre-line line-clamp-3">
                    {n.description}
                  </p>
                </div>

                <div className="pt-3 border-t glass-divider flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] glass-muted">
                  <div className="flex items-center space-x-3">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(n.publishedAt || n.createdAt)}</span>
                    </span>
                    {n.expiresAt && (
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Exp: {formatDate(n.expiresAt)}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {n.attachmentUrl && (
                      <a
                        href={n.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 glass-tint-blue rounded-lg"
                        title="View Attachment"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      onClick={() => openEditModal(n)}
                      className="p-1.5 glass-pill rounded-lg hover:text-blue-400"
                      title="Edit Notice"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteNotice(n.id)}
                      className="p-1.5 glass-tint-rose rounded-lg"
                      title="Delete Notice"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE NOTICE MODAL */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Post Hostel Bulletin / Notice"
        subtitle="Broadcast announcements to student residents via their portal and notification bell."
      >
        <form onSubmit={handleCreateNotice} className="space-y-4 text-xs">
          {NoticeFormFields()}
          <div className="flex justify-end space-x-2 pt-2 border-t glass-divider">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 glass-pill rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="glass-btn-primary flex items-center space-x-1.5 px-5 py-2 rounded-xl font-bold disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Publishing...' : 'Publish Notice'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT NOTICE MODAL */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setActiveNotice(null);
        }}
        title="Edit Notice"
        subtitle="Update existing hostel bulletin details."
      >
        <form onSubmit={handleEditNotice} className="space-y-4 text-xs">
          {NoticeFormFields()}
          <div className="flex justify-end space-x-2 pt-2 border-t glass-divider">
            <button
              type="button"
              onClick={() => {
                setEditModalOpen(false);
                setActiveNotice(null);
              }}
              className="px-4 py-2 glass-pill rounded-xl font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="glass-btn-primary flex items-center space-x-1.5 px-5 py-2 rounded-xl font-bold disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE NOTICE CONFIRMATION MODAL */}
      <Modal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Notice"
        subtitle="This bulletin will be permanently removed"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs glass-subtext">
            Are you sure you want to delete this notice? This action cannot be undone.
          </p>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="px-4 py-2 glass-pill rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteNotice}
              disabled={submitting}
              className="px-4 py-2 glass-btn-rose rounded-xl text-xs font-bold disabled:opacity-50"
            >
              {submitting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
