'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload } from 'lucide-react';
import Modal from '@/components/common/Modal';

export interface EditableStudentRecord {
  id: string;
  studentId?: string;
  fullName: string;
  phone: string;
  email?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  collegeName?: string | null;
  course?: string | null;
  year?: string | null;
  monthlyFee?: number | string | null;
  status?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  profilePhoto?: string | null;
  bedId?: string | null;
  room?: { roomNumber?: string } | null;
  bed?: { bedNumber?: string } | null;
}

export interface AvailableBedOption {
  bedId: string;
  bedNumber: string;
  roomNumber: string;
  floor: number;
  roomType?: string;
}

interface AdminStudentEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: EditableStudentRecord | null;
  availableBeds?: AvailableBedOption[];
  onSaved: (updatedStudent?: Partial<EditableStudentRecord> & { id: string }, message?: string) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export default function AdminStudentEditModal({
  isOpen,
  onClose,
  student,
  availableBeds,
  onSaved,
}: AdminStudentEditModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    parentName: '',
    parentPhone: '',
    collegeName: '',
    course: '',
    year: '1st Year',
    monthlyFee: '5000',
    status: 'ACTIVE',
    address: '',
    emergencyContact: '',
    bedId: '',
    profilePhoto: '' as string | null,
  });

  useEffect(() => {
    if (student && isOpen) {
      setErrorMsg(null);
      setPhotoSuccess(null);
      setForm({
        fullName: student.fullName || '',
        phone: student.phone || '',
        email: student.email || '',
        parentName: student.parentName || '',
        parentPhone: student.parentPhone || '',
        collegeName: student.collegeName || '',
        course: student.course || '',
        year: student.year || '1st Year',
        monthlyFee: String(student.monthlyFee ?? 5000),
        status: student.status || 'ACTIVE',
        address: student.address || '',
        emergencyContact: student.emergencyContact || '',
        bedId: student.bedId || '',
        profilePhoto: student.profilePhoto || null,
      });
    }
  }, [student, isOpen]);

  if (!student) return null;

  const isDemoRecord = student.id.startsWith('demo-');

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setPhotoSuccess(null);

    if (!ALLOWED_TYPES.includes(file.type || 'image/jpeg')) {
      setErrorMsg('Invalid image format. Only JPG, PNG, and WEBP images are supported.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setErrorMsg('Image size must be less than 5MB.');
      return;
    }

    setUploadingPhoto(true);
    try {
      if (isDemoRecord) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setForm((prev) => ({ ...prev, profilePhoto: reader.result as string }));
            setPhotoSuccess('Photo preview updated for demo resident.');
          }
          setUploadingPhoto(false);
        };
        reader.readAsDataURL(file);
        return;
      }

      const fd = new FormData();
      fd.append('photo', file);
      const res = await fetch(`/api/students/${student.id}/photo`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      const uploadedUrl = data.profilePhoto || data.photoUrl;

      if (res.ok && data.success && uploadedUrl) {
        setForm((prev) => ({ ...prev, profilePhoto: uploadedUrl }));
        setPhotoSuccess('Student photo uploaded & saved.');
        onSaved({ id: student.id, profilePhoto: uploadedUrl });
      } else {
        setErrorMsg(data.error || 'Failed to upload student photo.');
      }
    } catch {
      setErrorMsg('Network error while uploading student photo.');
    } finally {
      if (!isDemoRecord) setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      if (isDemoRecord) {
        onSaved(
          {
            id: student.id,
            fullName: form.fullName,
            phone: form.phone,
            email: form.email || null,
            parentName: form.parentName,
            parentPhone: form.parentPhone,
            collegeName: form.collegeName,
            course: form.course,
            year: form.year,
            monthlyFee: form.monthlyFee,
            status: form.status,
            address: form.address,
            emergencyContact: form.emergencyContact,
            profilePhoto: form.profilePhoto,
          },
          'Resident profile & photo updated in demo view.'
        );
        onClose();
        return;
      }

      const payload: Record<string, any> = {
        fullName: form.fullName,
        phone: form.phone,
        email: form.email,
        parentName: form.parentName,
        parentPhone: form.parentPhone,
        collegeName: form.collegeName,
        course: form.course,
        year: form.year,
        monthlyFee: form.monthlyFee,
        status: form.status,
        address: form.address,
        emergencyContact: form.emergencyContact,
        profilePhoto: form.profilePhoto,
      };
      if (availableBeds) {
        payload.bedId = form.bedId;
      }

      const res = await fetch(`/api/students/${student.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        onSaved(
          {
            id: student.id,
            fullName: form.fullName,
            phone: form.phone,
            email: form.email,
            collegeName: form.collegeName,
            course: form.course,
            year: form.year,
            status: form.status,
            profilePhoto: form.profilePhoto,
          },
          data.message || 'Resident profile updated successfully.'
        );
        onClose();
      } else {
        setErrorMsg(data.error || 'Failed to update student profile.');
      }
    } catch {
      setErrorMsg('Network error while saving profile changes.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !submitting && !uploadingPhoto && onClose()}
      title="Edit Student Profile & Photo"
      subtitle={`${student.fullName}${student.studentId ? ` • ${student.studentId}` : ''}`}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && <div className="p-3 glass-tint-rose rounded-xl font-semibold">{errorMsg}</div>}
        {photoSuccess && <div className="p-3 glass-tint-emerald rounded-xl font-semibold">{photoSuccess}</div>}

        {/* Student Photo Upload Panel */}
        <div className="glass-inset rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="relative w-16 h-16 rounded-2xl glass-tint-indigo overflow-hidden flex items-center justify-center text-xl font-black border border-white/25 shrink-0">
              {form.profilePhoto ? (
                <img src={form.profilePhoto} alt={form.fullName || 'Student'} className="w-full h-full object-cover" />
              ) : (
                (form.fullName || 'S').charAt(0).toUpperCase()
              )}
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>
            <div>
              <p className="font-bold glass-text text-sm">Student Profile Photo</p>
              <p className="glass-muted text-[11px] mt-0.5">
                Upload JPG, PNG, or WEBP up to 5MB. Syncs to both Admin and Student portals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto || submitting}
              onClick={() => fileInputRef.current?.click()}
              className="glass-btn-primary inline-flex items-center px-3.5 py-2 rounded-xl font-bold disabled:opacity-50"
            >
              {uploadingPhoto ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 mr-1.5" />
                  <span>{form.profilePhoto ? 'Change Photo' : 'Upload Photo'}</span>
                </>
              )}
            </button>
            {form.profilePhoto && (
              <button
                type="button"
                disabled={uploadingPhoto || submitting}
                onClick={() => {
                  setForm((prev) => ({ ...prev, profilePhoto: null }));
                  setPhotoSuccess('Photo cleared — click Save Changes to apply.');
                }}
                className="glass-tint-rose inline-flex items-center px-3 py-2 rounded-xl font-bold disabled:opacity-50"
                title="Remove student photo"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold glass-subtext mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            >
              <option value="ACTIVE">Active</option>
              <option value="NOTICE_PERIOD">Notice Period</option>
              <option value="LEFT">Left Hostel</option>
            </select>
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Phone *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Parent / Guardian Name</label>
            <input
              type="text"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Parent Phone</label>
            <input
              type="text"
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">College</label>
            <input
              type="text"
              value={form.collegeName}
              onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold glass-subtext mb-1">Course</label>
              <input
                type="text"
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="w-full px-3 py-2 glass-input rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold glass-subtext mb-1">Year</label>
              <select
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full px-3 py-2 glass-input rounded-xl"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Monthly Fee (₹)</label>
            <input
              type="number"
              required
              value={form.monthlyFee}
              onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl font-bold"
            />
          </div>
          <div>
            <label className="block font-bold glass-subtext mb-1">Emergency Contact</label>
            <input
              type="text"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            />
          </div>
        </div>

        {availableBeds && (
          <div>
            <label className="block font-bold glass-subtext mb-1">Room & Bed Assignment</label>
            <select
              value={form.bedId}
              onChange={(e) => setForm({ ...form, bedId: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-xl"
            >
              {student.bedId && (
                <option value={student.bedId}>
                  Current: Room {student.room?.roomNumber} • {student.bed?.bedNumber}
                </option>
              )}
              {!student.bedId && <option value="">-- Unassigned --</option>}
              {availableBeds.map((b) => (
                <option key={b.bedId} value={b.bedId}>
                  Room {b.roomNumber} (Floor {b.floor}) • {b.bedNumber}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block font-bold glass-subtext mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 glass-input rounded-xl"
          />
        </div>

        <div className="flex justify-end space-x-2 pt-3 border-t glass-divider">
          <button
            type="button"
            disabled={submitting || uploadingPhoto}
            onClick={onClose}
            className="px-4 py-2 font-bold glass-pill rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="inline-flex items-center px-5 py-2 font-bold glass-btn-primary rounded-xl disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                <span>Save Profile Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
