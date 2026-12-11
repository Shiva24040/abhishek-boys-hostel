'use client';

import React, { useState, useEffect } from 'react';
import { UserCheck, Plus, LogOut } from 'lucide-react';
import Modal from '@/components/common/Modal';
import { formatDate } from '@/lib/formatters';

export default function VisitorsPage() {
  const [visitors, setVisitors] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    visitorName: '',
    phone: '',
    studentId: '',
    studentName: '',
    roomNumber: '',
    entryTime: '',
    purpose: 'Personal visit',
    idProofType: 'Aadhaar / Voter ID',
  });

  useEffect(() => {
    fetchVisitors();
    fetchStudents();
  }, []);

  const fetchVisitors = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/visitors');
      const data = await res.json();
      if (data.success) {
        setVisitors(data.visitors);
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

  const handleStudentSelect = (studentId: string) => {
    if (!studentId) {
      setForm({ ...form, studentId: '', studentName: '', roomNumber: '' });
      return;
    }
    const selected = students.find((s) => s.id === studentId);
    if (selected) {
      setForm({
        ...form,
        studentId: selected.id,
        studentName: selected.fullName,
        roomNumber: selected.roomNumber || '—',
      });
    }
  };

  const handleLogVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        setForm({
          visitorName: '',
          phone: '',
          studentId: '',
          studentName: '',
          roomNumber: '',
          entryTime: '',
          purpose: 'Personal visit',
          idProofType: 'Aadhaar / Voter ID',
        });
        fetchVisitors();
      } else {
        setFormError(data.error || 'Failed to log visitor');
      }
    } catch {
      setFormError('Network error while logging visitor');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordExit = async (id: string) => {
    try {
      const res = await fetch('/api/visitors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (data.success) {
        fetchVisitors();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const currentlyInside = visitors.filter((v) => !v.exitTime);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Visitor Management</h1>
          <p className="text-xs glass-muted mt-0.5">
            Log hostel guests, verify guardian identity, and track entry/exit timings strictly.
          </p>
        </div>

        <button
          onClick={() => {
            const nowTime = new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            });
            setForm((prev) => ({ ...prev, entryTime: nowTime }));
            setModalOpen(true);
          }}
          className="glass-btn-primary inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Log New Visitor</span>
        </button>
      </div>

      {currentlyInside.length > 0 && (
        <div className="p-4 glass-tint-blue rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2.5 text-xs">
            <UserCheck className="w-5 h-5 shrink-0" />
            <span>
              <strong>{currentlyInside.length} guest(s)</strong> currently checked-in without exit time logged.
              Hostel visiting hours end at 7:00 PM sharp.
            </span>
          </div>
        </div>
      )}

      {/* Visitors List Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center glass-muted text-xs">Loading visitor logs...</div>
        ) : visitors.length === 0 ? (
          <div className="p-12 text-center glass-muted text-xs">No visitor logs recorded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-4">Visitor Name</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Resident Visited</th>
                  <th className="px-6 py-4">Room</th>
                  <th className="px-6 py-4">Date & In Time</th>
                  <th className="px-6 py-4">Out Time</th>
                  <th className="px-6 py-4">Purpose</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map((v) => {
                  const isInside = !v.exitTime;
                  return (
                    <tr key={v.id} className="glass-table-row">
                      <td className="px-6 py-4 font-bold glass-text">{v.visitorName}</td>
                      <td className="px-6 py-4 glass-subtext">{v.phone}</td>
                      <td className="px-6 py-4 font-medium glass-text">{v.studentName}</td>
                      <td className="px-6 py-4 font-semibold glass-subtext">Room {v.roomNumber}</td>
                      <td className="px-6 py-4">
                        <span className="glass-text block">{formatDate(v.visitDate)}</span>
                        <span className="text-[11px] text-emerald-400 font-medium">{v.entryTime}</span>
                      </td>
                      <td className="px-6 py-4">
                        {v.exitTime ? (
                          <span className="glass-subtext font-medium">{v.exitTime}</span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full glass-tint-blue text-[10px] font-bold">
                            Inside Lounge
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 glass-muted max-w-[200px] truncate">{v.purpose}</td>
                      <td className="px-6 py-4 text-right">
                        {isInside ? (
                          <button
                            onClick={() => handleRecordExit(v.id)}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 glass-btn-rose rounded-xl text-xs font-bold"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Log Exit</span>
                          </button>
                        ) : (
                          <span className="text-[11px] glass-muted font-semibold">Exited</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Visitor Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Visitor Entry"
        subtitle="Record guest details in the hostel entry registry"
      >
        <form onSubmit={handleLogVisitor} className="space-y-4">
          {formError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{formError}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Visitor Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. S. K. Kumar"
                value={form.visitorName}
                onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="+91 94112 00000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Select Resident Being Visited *
            </label>
            <select
              required
              value={form.studentId}
              onChange={(e) => handleStudentSelect(e.target.value)}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="">-- Choose Resident --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentId}) - Room {s.roomNumber || 'N/A'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Entry Time</label>
              <input
                type="text"
                value={form.entryTime}
                onChange={(e) => setForm({ ...form, entryTime: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">ID Proof</label>
              <select
                value={form.idProofType}
                onChange={(e) => setForm({ ...form, idProofType: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="Aadhaar / Voter ID">Aadhaar / Voter ID</option>
                <option value="Driving License">Driving License</option>
                <option value="Government Employee ID">Government Employee ID</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Purpose of Visit *</label>
            <input
              type="text"
              required
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              placeholder="e.g. Delivering winter clothes and medicines"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !form.visitorName || !form.studentName}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Logging...' : 'Confirm Entry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
