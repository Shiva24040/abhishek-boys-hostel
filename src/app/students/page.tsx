'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Users, UserPlus, Search, Eye, LogOut, Trash2, Edit, Camera } from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import AdminStudentEditModal from '@/components/admin/AdminStudentEditModal';
import { formatDate } from '@/lib/formatters';

const DEFAULT_STUDENT_PHOTO =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250';

export default function StudentsPage() {
  const registerPhotoInputRef = useRef<HTMLInputElement>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [counts, setCounts] = useState({ total: 0, active: 0, notice: 0, left: 0 });
  const [defaultFee, setDefaultFee] = useState('5000');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [availableBeds, setAvailableBeds] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [registerModal, setRegisterModal] = useState(false);
  const [editModal, setEditModal] = useState<{ isOpen: boolean; student: any | null }>({
    isOpen: false,
    student: null,
  });
  const [checkoutModal, setCheckoutModal] = useState<{ isOpen: boolean; student: any | null }>({
    isOpen: false,
    student: null,
  });
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; student: any | null }>({
    isOpen: false,
    student: null,
  });

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    parentName: '',
    parentPhone: '',
    collegeName: '',
    course: '',
    year: '1st Year',
    bedId: '',
    joiningDate: new Date().toISOString().split('T')[0],
    address: '',
    emergencyContact: '',
    profilePhoto:
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
    idProofType: 'Aadhaar Card',
    monthlyFee: '5000',
    securityDeposit: '5000',
  });

  const [checkoutData, setCheckoutData] = useState({
    checkoutDate: new Date().toISOString().split('T')[0],
    remarks: 'Routine course completion checkout',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchStudents();
    fetchAvailableBeds();
  }, [statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchStudents();
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      let url = `/api/students?status=${statusFilter}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setStudents(data.students);
        if (data.counts) setCounts(data.counts);
        if (data.defaultMonthlyFee) {
          const feeStr = String(data.defaultMonthlyFee);
          setDefaultFee(feeStr);
          setForm((prev) => ({
            ...prev,
            monthlyFee: prev.monthlyFee === '5000' ? feeStr : prev.monthlyFee,
            securityDeposit: prev.securityDeposit === '5000' ? feeStr : prev.securityDeposit,
          }));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableBeds = async () => {
    try {
      const res = await fetch('/api/rooms');
      const data = await res.json();
      if (data.success) {
        const available: any[] = [];
        data.rooms.forEach((r: any) => {
          r.beds.forEach((b: any) => {
            if (!b.isOccupied) {
              available.push({
                bedId: b.id,
                bedNumber: b.bedNumber,
                roomId: r.id,
                roomNumber: r.roomNumber,
                floor: r.floor,
                roomType: r.roomType,
              });
            }
          });
        });
        setAvailableBeds(available);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setRegisterModal(false);
        setForm({
          fullName: '',
          phone: '',
          email: '',
          parentName: '',
          parentPhone: '',
          collegeName: '',
          course: '',
          year: '1st Year',
          bedId: '',
          joiningDate: new Date().toISOString().split('T')[0],
          address: '',
          emergencyContact: '',
          profilePhoto:
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
          idProofType: 'Aadhaar Card',
          monthlyFee: defaultFee,
          securityDeposit: defaultFee,
        });
        fetchStudents();
        fetchAvailableBeds();
      } else {
        setErrorMsg(data.error || 'Failed to register student');
      }
    } catch {
      setErrorMsg('Error submitting student registration');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterPhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type || 'image/jpeg')) {
      setErrorMsg('Invalid image format. Only JPG, PNG, and WEBP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Student photo must be less than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setErrorMsg(null);
        setForm((prev) => ({ ...prev, profilePhoto: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutModal.student) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/students/${checkoutModal.student.id}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutData),
      });
      const data = await res.json();
      if (data.success) {
        setCheckoutModal({ isOpen: false, student: null });
        fetchStudents();
        fetchAvailableBeds();
      } else {
        setErrorMsg(data.error || 'Failed to checkout student');
      }
    } catch {
      setErrorMsg('Network error during checkout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!deleteModal.student) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/students/${deleteModal.student.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setDeleteModal({ isOpen: false, student: null });
        fetchStudents();
        fetchAvailableBeds();
      } else {
        setErrorMsg(data.error || 'Failed to remove resident');
      }
    } catch {
      setErrorMsg('Network error while removing resident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Students / Residents</h1>
          <p className="text-xs glass-muted mt-0.5">
            Register new residents, manage room and bed assignments, and edit student profiles &amp; photos.
          </p>
        </div>

        <button
          onClick={() => {
            setErrorMsg(null);
            fetchAvailableBeds();
            setRegisterModal(true);
          }}
          className="glass-btn-primary inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Resident</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl p-3.5 text-xs font-bold flex items-center justify-between ${
            feedback.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="underline ml-3">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold glass-muted uppercase">Total Residents</div>
          <div className="text-2xl font-black glass-text mt-1">{counts.total}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-emerald-400 uppercase">Active Staying</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{counts.active}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-amber-400 uppercase">Notice Period</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{counts.notice}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold glass-muted uppercase">Vacated / Left</div>
          <div className="text-2xl font-black glass-subtext mt-1">{counts.left}</div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="glass-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Residents' },
            { id: 'ACTIVE', label: 'Active' },
            { id: 'NOTICE_PERIOD', label: 'Notice Period' },
            { id: 'LEFT', label: 'Left Hostel' },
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
            placeholder="Search name, ID, phone, college..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 pl-9 pr-3 py-1.5 text-xs glass-input rounded-xl"
          />
        </div>
      </div>

      {/* Students Table */}
      <div className="glass-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center glass-muted text-xs">Loading residents...</div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center glass-muted">
            <Users className="w-10 h-10 glass-muted mx-auto mb-2" />
            <p className="font-bold glass-text text-sm">No residents found</p>
            <p className="text-xs glass-muted mt-1">Adjust filters or register a new resident.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="glass-table-head font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-4">Student Name & ID</th>
                  <th className="px-6 py-4">Room & Bed</th>
                  <th className="px-6 py-4">College & Course</th>
                  <th className="px-6 py-4">Phone & Parent</th>
                  <th className="px-6 py-4">Joined Date</th>
                  <th className="px-6 py-4">Fee Status</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st.id} className="glass-table-row">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <img
                          src={
                            st.profilePhoto ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250'
                          }
                          alt={st.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-white/25 shadow-sm"
                        />
                        <div>
                          <Link
                            href={`/students/${st.id}`}
                            className="font-bold glass-text hover:text-blue-400 transition"
                          >
                            {st.fullName}
                          </Link>
                          <div className="text-[11px] glass-muted">{st.studentId}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {st.roomNumber && st.roomNumber !== '—' ? (
                        <div>
                          <span className="font-bold glass-text">Room {st.roomNumber}</span>
                          <span className="text-[11px] glass-muted block">{st.bedNumber}</span>
                        </div>
                      ) : (
                        <span className="glass-muted italic">Unassigned</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <div className="font-medium glass-subtext truncate max-w-[160px]">{st.collegeName}</div>
                      <div className="text-[11px] glass-muted">
                        {st.course} ({st.year})
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="glass-text font-medium">{st.phone}</div>
                      <div className="text-[11px] glass-muted">
                        P: {st.parentName} ({st.parentPhone})
                      </div>
                    </td>

                    <td className="px-6 py-4 glass-subtext font-medium">{formatDate(st.joiningDate)}</td>

                    <td className="px-6 py-4">
                      {st.latestPayment ? <Badge status={st.latestPayment.status} /> : <Badge status="PENDING" />}
                    </td>

                    <td className="px-6 py-4">
                      <Badge status={st.status} />
                    </td>

                    <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          fetchAvailableBeds();
                          setEditModal({
                            isOpen: true,
                            student: {
                              ...st,
                              room: st.roomNumber && st.roomNumber !== '—' ? { roomNumber: st.roomNumber } : null,
                              bed: st.bedNumber && st.bedNumber !== '—' ? { bedNumber: st.bedNumber } : null,
                            },
                          });
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-tint-blue rounded-xl text-xs font-bold hover:opacity-90 transition"
                        title="Edit Student Profile & Photo"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit / Photo</span>
                      </button>

                      <Link
                        href={`/students/${st.id}`}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-pill rounded-xl text-xs font-bold"
                        title="View Full Profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Profile</span>
                      </Link>

                      {st.status !== 'LEFT' && (
                        <button
                          onClick={() => setCheckoutModal({ isOpen: true, student: st })}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-tint-amber rounded-xl text-xs font-bold hover:opacity-90 transition"
                          title="Check-Out Resident"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Exit</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setDeleteModal({ isOpen: true, student: st });
                        }}
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 glass-tint-rose rounded-xl text-xs font-bold hover:opacity-90 transition"
                        title="Remove Resident"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registration Modal */}
      <Modal
        isOpen={registerModal}
        onClose={() => setRegisterModal(false)}
        title="Register New Resident"
        subtitle="Fill in student details and allocate an available bed."
        maxWidth="2xl"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          {errorMsg && <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{errorMsg}</div>}

          {/* Student Photo Upload at Registration */}
          <div className="glass-inset rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <img
                src={form.profilePhoto || DEFAULT_STUDENT_PHOTO}
                alt="Student Preview"
                className="w-14 h-14 rounded-2xl object-cover border border-white/25 shrink-0"
              />
              <div>
                <p className="text-xs font-bold glass-text">Student Photo (Optional)</p>
                <p className="text-[11px] glass-muted">Upload JPG, PNG, or WEBP up to 5MB</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={registerPhotoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleRegisterPhotoSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => registerPhotoInputRef.current?.click()}
                className="glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl"
              >
                <Camera className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />
                Upload Student Photo
              </button>
              {form.profilePhoto !== DEFAULT_STUDENT_PHOTO && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, profilePhoto: DEFAULT_STUDENT_PHOTO }))}
                  className="glass-pill px-2.5 py-1.5 text-xs font-bold rounded-xl glass-muted"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold glass-muted uppercase tracking-wider mb-2">
              1. Personal & Contact Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sameer Dixit"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98110 00000"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Email</label>
                <input
                  type="email"
                  placeholder="sameer@gmail.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold glass-muted uppercase tracking-wider mb-2">
              2. Parent & Emergency Contact
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Parent / Guardian Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Dixit"
                  value={form.parentName}
                  onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Parent Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 94110 00000"
                  value={form.parentPhone}
                  onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Emergency Contact</label>
                <input
                  type="text"
                  placeholder="+91 94110 00000 (Father)"
                  value={form.emergencyContact}
                  onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold glass-muted uppercase tracking-wider mb-2">3. College & Course</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">College Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bennett University"
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Course *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech Computer Science"
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1">Year of Study</label>
                <select
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-4 glass-tint-blue rounded-2xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider">
              4. Bed & Room Allocation (Single Occupancy Enforced)
            </h4>

            <div>
              <label className="block text-xs font-bold glass-text mb-1">Select Available Bed *</label>
              <select
                required
                value={form.bedId}
                onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl font-medium"
              >
                <option value="">-- Choose a vacant bed ({availableBeds.length} vacant) --</option>
                {availableBeds.map((b) => (
                  <option key={b.bedId} value={b.bedId}>
                    Room {b.roomNumber} (Floor {b.floor} - {b.roomType}) • {b.bedNumber}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold glass-text mb-1">Joining Date</label>
                <input
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-text mb-1">Monthly Fee (₹) *</label>
                <input
                  type="number"
                  value={form.monthlyFee}
                  onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold glass-text mb-1">Security Deposit (₹)</label>
                <input
                  type="number"
                  value={form.securityDeposit}
                  onChange={(e) => setForm({ ...form, securityDeposit: e.target.value })}
                  className="w-full px-3 py-2 text-xs glass-input rounded-xl"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Permanent Address</label>
            <input
              type="text"
              placeholder="House, Street, City, State, Pin Code"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t glass-divider">
            <button
              type="button"
              onClick={() => setRegisterModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !form.bedId}
              className="px-6 py-2.5 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register & Assign Bed'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Checkout Modal */}
      <Modal
        isOpen={checkoutModal.isOpen}
        onClose={() => setCheckoutModal({ isOpen: false, student: null })}
        title="Check-Out Resident"
        subtitle={`Process leaving formalities for ${checkoutModal.student?.fullName || ''}`}
      >
        <form onSubmit={handleCheckout} className="space-y-4">
          {errorMsg && <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{errorMsg}</div>}
          <div className="p-4 glass-tint-rose rounded-2xl text-xs space-y-1">
            <div className="font-bold text-sm">Resident Check-Out Confirmation</div>
            <p>
              Resident: <strong>{checkoutModal.student?.fullName}</strong> ({checkoutModal.student?.studentId})
            </p>
            <p>
              Assigned: Room {checkoutModal.student?.roomNumber} - {checkoutModal.student?.bedNumber}
            </p>
            <p className="pt-1 opacity-85">
              Upon check-out, this bed will be released immediately and made available for new admissions.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Leaving Date</label>
            <input
              type="date"
              required
              value={checkoutData.checkoutDate}
              onChange={(e) => setCheckoutData({ ...checkoutData, checkoutDate: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Check-Out Remarks</label>
            <textarea
              rows={2}
              value={checkoutData.remarks}
              onChange={(e) => setCheckoutData({ ...checkoutData, remarks: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              placeholder="e.g. Keys returned, security deposit refunded"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setCheckoutModal({ isOpen: false, student: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-rose rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Confirm Checkout & Release Bed'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Profile & Photo Modal */}
      <AdminStudentEditModal
        isOpen={editModal.isOpen}
        onClose={() => setEditModal({ isOpen: false, student: null })}
        student={editModal.student}
        availableBeds={availableBeds}
        onSaved={(updated, message) => {
          if (updated) {
            setStudents((prev) =>
              prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
            );
          }
          if (message) {
            setFeedback({ type: 'success', text: message });
            fetchStudents();
            fetchAvailableBeds();
          }
        }}
      />

      {/* Remove Resident Confirmation Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => !submitting && setDeleteModal({ isOpen: false, student: null })}
        title="Remove Resident"
        subtitle={`Permanently delete ${deleteModal.student?.fullName || ''}`}
      >
        {deleteModal.student && (
          <div className="space-y-4">
            {errorMsg && <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{errorMsg}</div>}
            <div className="p-4 glass-tint-rose rounded-2xl text-xs space-y-1">
              <div className="font-bold text-sm">Confirm Resident Removal</div>
              <p>
                Resident: <strong>{deleteModal.student.fullName}</strong> ({deleteModal.student.studentId})
              </p>
              <p>
                Any assigned bed ({deleteModal.student.roomNumber !== '—' ? `Room ${deleteModal.student.roomNumber}` : 'Unassigned'}) will be released and their login account deactivated.
              </p>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setDeleteModal({ isOpen: false, student: null })}
                className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleRemoveStudent}
                className="inline-flex items-center space-x-1.5 px-5 py-2 text-xs font-bold glass-btn-rose rounded-xl disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{submitting ? 'Removing...' : 'Remove Resident'}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
