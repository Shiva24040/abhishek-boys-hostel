'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  CheckCircle2,
  Wrench,
  Wifi,
  Droplet,
  Lightbulb,
  Fan,
  Bed,
  Bath,
  Clock,
  AlertCircle,
} from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import { formatDate, formatDateTime } from '@/lib/formatters';

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [counts, setCounts] = useState({ open: 0, inProgress: 0, resolved: 0 });
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [newModal, setNewModal] = useState(false);
  const [updateModal, setUpdateModal] = useState<{ isOpen: boolean; complaint: any | null }>({
    isOpen: false,
    complaint: null,
  });

  const [form, setForm] = useState({
    studentId: '',
    title: '',
    description: '',
    studentName: '',
    roomNumber: '',
    category: 'FAN',
    priority: 'MEDIUM',
  });

  const [updateStatus, setUpdateStatus] = useState('IN_PROGRESS');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    fetchComplaints();
    fetchStudents();
  }, [statusFilter, categoryFilter]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const url = `/api/complaints?status=${statusFilter}&category=${categoryFilter}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setComplaints(data.complaints);
        if (data.counts) setCounts(data.counts);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/students?status=ACTIVE');
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
      }
    } catch {}
  };

  const handleSelectStudent = (sid: string) => {
    const found = students.find((s) => s.id === sid);
    if (found) {
      setForm((prev) => ({
        ...prev,
        studentId: found.id,
        studentName: found.fullName,
        roomNumber: found.roomNumber && found.roomNumber !== '—' ? found.roomNumber : 'General',
      }));
    } else {
      setForm((prev) => ({ ...prev, studentId: '' }));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setNewModal(false);
        setForm({
          studentId: '',
          title: '',
          description: '',
          studentName: '',
          roomNumber: '',
          category: 'MAINTENANCE',
          priority: 'MEDIUM',
        });
        fetchComplaints();
      } else {
        setErrorBanner(data.error || 'Failed to lodge complaint');
      }
    } catch {
      setErrorBanner('Network error while submitting complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateModal.complaint) return;
    setSubmitting(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/complaints', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: updateModal.complaint.id,
          status: updateStatus,
          resolutionNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setUpdateModal({ isOpen: false, complaint: null });
        fetchComplaints();
      } else {
        setErrorBanner(data.error || 'Failed to update complaint');
      }
    } catch {
      setErrorBanner('Network error while updating complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const openUpdate = (complaint: any) => {
    setUpdateStatus(complaint.status);
    setResolutionNotes(complaint.resolutionNotes || '');
    setUpdateModal({ isOpen: true, complaint });
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'FAN':
        return <Fan className="w-4 h-4 text-blue-400" />;
      case 'LIGHT':
        return <Lightbulb className="w-4 h-4 text-amber-400" />;
      case 'WATER':
        return <Droplet className="w-4 h-4 text-sky-400" />;
      case 'WIFI':
        return <Wifi className="w-4 h-4 text-indigo-400" />;
      case 'BATHROOM':
        return <Bath className="w-4 h-4 text-teal-400" />;
      case 'BED':
        return <Bed className="w-4 h-4 text-purple-400" />;
      default:
        return <Wrench className="w-4 h-4 glass-muted" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Complaints & Maintenance</h1>
          <p className="text-xs glass-muted mt-0.5">
            Log electrical, plumbing, Wi-Fi, and room maintenance requests with real-time status updates.
          </p>
        </div>

        <button
          onClick={() => setNewModal(true)}
          className="glass-btn-primary inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>New Complaint</span>
        </button>
      </div>

      {errorBanner && (
        <div className="glass-tint-rose px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between">
          <span className="inline-flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </span>
          <button type="button" onClick={() => setErrorBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-amber-400 uppercase">Open Issues</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{counts.open}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-indigo-400 uppercase">In Progress</div>
          <div className="text-2xl font-black text-indigo-400 mt-1">{counts.inProgress}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-emerald-400 uppercase">Resolved</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{counts.resolved}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="glass-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Complaints' },
            { id: 'OPEN', label: 'Open' },
            { id: 'IN_PROGRESS', label: 'In Progress' },
            { id: 'RESOLVED', label: 'Resolved' },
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

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-1.5 text-xs glass-input rounded-xl font-medium"
        >
          <option value="ALL">All Categories</option>
          <option value="MAINTENANCE">General Maintenance</option>
          <option value="ELECTRICAL">Electrical</option>
          <option value="PLUMBING">Plumbing</option>
          <option value="FAN">Fan / Air Circulation</option>
          <option value="LIGHT">Light / Tube</option>
          <option value="WATER">Water Supply</option>
          <option value="WIFI">Wi-Fi & Internet</option>
          <option value="BATHROOM">Bathroom & Toilet</option>
          <option value="BED">Bed & Furniture</option>
          <option value="MESS">Mess / Food</option>
          <option value="CLEANING">Housekeeping</option>
          <option value="OTHER">Other Issues</option>
        </select>
      </div>

      {/* Complaints List */}
      {loading ? (
        <div className="p-12 text-center glass-muted text-xs">Loading complaints...</div>
      ) : complaints.length === 0 ? (
        <div className="p-12 glass-card rounded-3xl text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-bold glass-text">No complaints in this view</p>
          <p className="text-xs glass-muted mt-1">All maintenance issues are handled!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((c) => (
            <div key={c.id} className="glass-card-hover rounded-3xl p-5 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2.5 rounded-xl glass-inset">{getCategoryIcon(c.category)}</div>
                    <div>
                      <h3 className="text-sm font-bold glass-text">{c.title}</h3>
                      <span className="text-[11px] font-semibold glass-muted">
                        Room {c.roomNumber} • By {c.studentName}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-1 shrink-0">
                    <Badge status={c.status} />
                    <Badge status={c.priority} size="sm" />
                  </div>
                </div>

                <p className="text-xs glass-subtext mt-3 p-3 glass-inset rounded-2xl leading-relaxed">
                  {c.description}
                </p>

                {c.resolutionNotes && (
                  <div className="mt-2 p-2.5 glass-tint-emerald rounded-xl text-xs">
                    <span className="font-bold">Warden Notes: </span>
                    <span>{c.resolutionNotes}</span>
                  </div>
                )}

                {c.history && c.history.length > 0 && (
                  <div className="mt-2.5 space-y-1 border-t glass-divider pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider glass-muted flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>Status Timeline</span>
                    </div>
                    {c.history.map((h: any) => (
                      <div key={h.id} className="text-[11px] glass-muted flex items-center justify-between gap-2">
                        <span className="truncate">
                          <strong className="glass-subtext">{h.status.replace(/_/g, ' ')}</strong> — {h.note} ({h.changedBy})
                        </span>
                        <span className="shrink-0 text-[10px]">{formatDateTime(h.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t glass-divider text-xs glass-muted">
                <span>Filed {formatDate(c.createdAt)}</span>
                <button
                  onClick={() => openUpdate(c)}
                  className="px-3 py-1.5 glass-pill font-bold rounded-xl"
                >
                  Update Status
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      <Modal
        isOpen={newModal}
        onClose={() => setNewModal(false)}
        title="File Maintenance Complaint"
        subtitle="Report broken appliances, plumbing, lighting, or Wi-Fi faults"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Select Resident (Optional auto-fill)
            </label>
            <select
              value={form.studentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="">-- Enter manually or select resident --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} (Room {s.roomNumber || 'Unassigned'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Room Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. 101"
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Resident Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Ravi Kumar"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="MAINTENANCE">General Maintenance</option>
                <option value="ELECTRICAL">Electrical</option>
                <option value="PLUMBING">Plumbing</option>
                <option value="FAN">Fan Problem</option>
                <option value="LIGHT">Light / Tube Problem</option>
                <option value="WATER">Water / Tap Problem</option>
                <option value="WIFI">Wi-Fi Connection</option>
                <option value="BATHROOM">Bathroom Problem</option>
                <option value="BED">Bed / Wardrobe Problem</option>
                <option value="MESS">Mess / Food</option>
                <option value="CLEANING">Housekeeping</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="LOW">Low Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Complaint Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Geyser tripping switchboard"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Detailed Description *</label>
            <textarea
              rows={3}
              required
              placeholder="Explain the issue in detail..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setNewModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status Modal */}
      <Modal
        isOpen={updateModal.isOpen}
        onClose={() => setUpdateModal({ isOpen: false, complaint: null })}
        title="Update Complaint Status"
        subtitle={`Room ${updateModal.complaint?.roomNumber} • ${updateModal.complaint?.title}`}
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Status</label>
            <select
              value={updateStatus}
              onChange={(e) => setUpdateStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="OPEN">Open (Pending Inspection)</option>
              <option value="IN_PROGRESS">In Progress (Technician Assigned)</option>
              <option value="RESOLVED">Resolved (Work Completed)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Resolution Notes / Action Taken
            </label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              placeholder="e.g. Electrician replaced capacitor. Working smoothly."
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setUpdateModal({ isOpen: false, complaint: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
