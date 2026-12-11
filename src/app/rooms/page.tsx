'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BedDouble,
  Plus,
  Trash2,
  Edit,
  UserPlus,
  Search,
} from 'lucide-react';
import Badge from '@/components/common/Badge';
import Modal from '@/components/common/Modal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { getStoredSharingOptions, saveStoredSharingOptions } from '@/lib/hostelStore';

export default function RoomsPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [defaultMonthlyFee, setDefaultMonthlyFee] = useState(5000);
  const [unassignedStudents, setUnassignedStudents] = useState<any[]>([]);

  const [addRoomModal, setAddRoomModal] = useState(false);
  const [editRoomModal, setEditRoomModal] = useState<{ isOpen: boolean; room: any | null }>({
    isOpen: false,
    room: null,
  });
  const [assignBedModal, setAssignBedModal] = useState<{ isOpen: boolean; bed: any | null; room: any | null }>({
    isOpen: false,
    bed: null,
    room: null,
  });
  const [releaseBedModal, setReleaseBedModal] = useState<{ isOpen: boolean; bed: any | null }>({
    isOpen: false,
    bed: null,
  });
  const [deleteRoomModal, setDeleteRoomModal] = useState<{ isOpen: boolean; room: any | null }>({
    isOpen: false,
    room: null,
  });

  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: 1,
    totalBeds: 4,
    roomType: 'Standard Non-AC',
    amenities: 'Ceiling Fan, Study Desks, Lockers, Attached Washroom, Wi-Fi',
    notes: '',
  });

  const [editRoomForm, setEditRoomForm] = useState({
    floor: 1,
    totalBeds: 4,
    roomType: 'Standard Non-AC',
    amenities: '',
    notes: '',
  });

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetchRooms();
    fetchStudents();
  }, [floorFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchRooms();
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      let url = `/api/rooms?floor=${floorFilter}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRooms(data.rooms);
        if (data.defaultMonthlyFee) setDefaultMonthlyFee(data.defaultMonthlyFee);
        if (Array.isArray(data.rooms) && data.rooms.length > 0 && floorFilter === 'ALL' && !search.trim()) {
          const tierCounts: Record<'1-sharing' | '2-sharing' | '3-sharing', { total: number; available: number }> = {
            '1-sharing': { total: 0, available: 0 },
            '2-sharing': { total: 0, available: 0 },
            '3-sharing': { total: 0, available: 0 },
          };
          data.rooms.forEach((r: any) => {
            const t = (r.roomType || '').toLowerCase();
            let tier: '1-sharing' | '2-sharing' | '3-sharing' = '3-sharing';
            if (t.includes('1-sharing') || t.includes('single') || r.totalBeds === 1) tier = '1-sharing';
            else if (t.includes('2-sharing') || t.includes('double') || r.totalBeds === 2) tier = '2-sharing';
            const total = r.beds?.length || r.totalBeds || 0;
            const avail = r.availableCount ?? 0;
            tierCounts[tier].total += total;
            tierCounts[tier].available += avail;
          });
          const synced = getStoredSharingOptions().map((opt) => {
            const c = tierCounts[opt.id];
            if (c.total === 0) return opt;
            return {
              ...opt,
              totalBeds: c.total,
              availableBeds: c.available,
              status: (c.available > 0 ? 'AVAILABLE' : 'FULL') as 'AVAILABLE' | 'FULL',
            };
          });
          saveStoredSharingOptions(synced);
        }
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
        setUnassignedStudents(data.students.filter((s: any) => s.status !== 'LEFT'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roomForm),
      });
      const data = await res.json();
      if (data.success) {
        setAddRoomModal(false);
        setRoomForm({
          roomNumber: '',
          floor: 1,
          totalBeds: 4,
          roomType: 'Standard Non-AC',
          amenities: 'Ceiling Fan, Study Desks, Lockers, Attached Washroom, Wi-Fi',
          notes: '',
        });
        fetchRooms();
      } else {
        setActionError(data.error || 'Failed to create room');
      }
    } catch {
      setActionError('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditRoom = (room: any) => {
    setActionError(null);
    setEditRoomForm({
      floor: room.floor,
      totalBeds: room.totalBeds,
      roomType: room.roomType,
      amenities: room.amenities || '',
      notes: room.notes || '',
    });
    setEditRoomModal({ isOpen: true, room });
  };

  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRoomModal.room) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${editRoomModal.room.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editRoomForm),
      });
      const data = await res.json();
      if (data.success) {
        setEditRoomModal({ isOpen: false, room: null });
        fetchRooms();
      } else {
        setActionError(data.error || 'Failed to update room');
      }
    } catch {
      setActionError('Failed to update room');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBedAvailability = async (bed: any) => {
    try {
      const res = await fetch('/api/beds/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bedId: bed.id, isOccupied: !bed.isOccupied }),
      });
      const data = await res.json();
      if (data.success) {
        fetchRooms();
        fetchStudents();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssignBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignBedModal.bed || !selectedStudentId) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch('/api/beds/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudentId,
          bedId: assignBedModal.bed.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAssignBedModal({ isOpen: false, bed: null, room: null });
        setSelectedStudentId('');
        fetchRooms();
        fetchStudents();
      } else {
        setActionError(data.error || 'Failed to assign bed');
      }
    } catch {
      setActionError('Failed to assign bed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseBed = async () => {
    if (!releaseBedModal.bed) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch('/api/beds/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bedId: releaseBedModal.bed.id }),
      });
      const data = await res.json();
      if (data.success) {
        setReleaseBedModal({ isOpen: false, bed: null });
        fetchRooms();
        fetchStudents();
      } else {
        setActionError(data.error || 'Failed to release bed');
      }
    } catch {
      setActionError('Network error while releasing bed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!deleteRoomModal.room) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/rooms/${deleteRoomModal.room.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setDeleteRoomModal({ isOpen: false, room: null });
        fetchRooms();
      } else {
        setActionError(data.error || 'Cannot delete room with active residents');
      }
    } catch {
      setActionError('Network error while deleting room');
    } finally {
      setSubmitting(false);
    }
  };

  const totalRooms = rooms.length;
  const totalBeds = rooms.reduce((acc, r) => acc + r.totalBeds, 0);
  const occupiedBeds = rooms.reduce((acc, r) => acc + r.occupiedCount, 0);
  const availableBeds = totalBeds - occupiedBeds;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black glass-text">Rooms & Bed Management</h1>
          <p className="text-xs glass-muted mt-0.5">
            Configure rooms, visually monitor bed layouts, and allocate beds to registered students.
          </p>
        </div>

        <button
          onClick={() => {
            setActionError(null);
            setAddRoomModal(true);
          }}
          className="glass-btn-primary inline-flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Room</span>
        </button>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold glass-muted uppercase">Configured Rooms</div>
          <div className="text-2xl font-black glass-text mt-1">{totalRooms}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold glass-muted uppercase">Total Beds</div>
          <div className="text-2xl font-black glass-text mt-1">{totalBeds}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-indigo-400 uppercase">Occupied Beds</div>
          <div className="text-2xl font-black text-indigo-400 mt-1">{occupiedBeds}</div>
        </div>
        <div className="glass-card p-4 rounded-2xl">
          <div className="text-[11px] font-bold text-emerald-400 uppercase">Available Beds</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{availableBeds}</div>
        </div>
      </div>

      {/* Filters & Floor Tabs */}
      <div className="glass-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['ALL', '1', '2', '3', '4'].map((fl) => (
            <button
              key={fl}
              onClick={() => setFloorFilter(fl)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                floorFilter === fl ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              {fl === 'ALL' ? 'All Floors' : `Floor ${fl}`}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 glass-muted absolute left-3 top-2" />
          <input
            type="text"
            placeholder="Search room number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-60 pl-9 pr-3 py-1.5 text-xs glass-input rounded-xl"
          />
        </div>
      </div>

      {/* Rooms Visual Grid */}
      {loading ? (
        <div className="p-12 text-center glass-muted text-xs">Loading room diagrams...</div>
      ) : rooms.length === 0 ? (
        <div className="p-12 glass-card rounded-3xl text-center">
          <BedDouble className="w-10 h-10 glass-muted mx-auto mb-2" />
          <p className="text-sm font-bold glass-text">No rooms found</p>
          <p className="text-xs glass-muted mt-1">Try adjusting filters or add a new room.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rooms.map((room) => {
            const isFull = room.availableCount === 0;

            return (
              <div key={room.id} className="glass-card rounded-3xl overflow-hidden flex flex-col justify-between">
                <div className="p-5 border-b glass-divider glass-inset flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className="text-xl font-black glass-text">Room {room.roomNumber}</span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full glass-pill">
                        Floor {room.floor}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full glass-tint-blue">
                        {room.roomType}
                      </span>
                    </div>
                    <p className="text-[11px] glass-muted mt-1">{room.amenities}</p>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        isFull ? 'glass-tint-rose' : 'glass-tint-emerald'
                      }`}
                    >
                      {room.occupiedCount} / {room.totalBeds} Occupied
                    </span>
                    <button
                      onClick={() => openEditRoom(room)}
                      className="p-1.5 glass-pill rounded-lg hover:text-blue-400 transition"
                      title="Edit Room Details"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {room.occupiedCount === 0 && (
                      <button
                        onClick={() => setDeleteRoomModal({ isOpen: true, room })}
                        className="p-1.5 glass-tint-rose rounded-lg hover:opacity-80 transition"
                        title="Delete Room"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1">
                  <div className="text-[10px] font-bold glass-muted uppercase tracking-widest mb-3 flex items-center justify-between">
                    <span>Visual Bed Layout</span>
                    <span className="font-normal">
                      {room.availableCount} bed{room.availableCount === 1 ? '' : 's'} available
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {room.beds.map((bed: any) => {
                      const isOccupied = bed.isOccupied;

                      return (
                        <div
                          key={bed.id}
                          className={`p-3.5 rounded-2xl transition-all ${
                            isOccupied
                              ? 'glass-inset'
                              : 'glass-tint-emerald border-dashed hover:brightness-110'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <span className="text-base">🛏️</span>
                              <span className="font-bold text-xs glass-text">{bed.bedNumber}</span>
                            </div>

                            <Badge status={isOccupied ? 'OCCUPIED' : 'AVAILABLE'} size="sm" />
                          </div>

                          <div className="mt-2.5 pt-2 border-t glass-divider">
                            {isOccupied && bed.student ? (
                              <div className="space-y-1">
                                <Link
                                  href={`/students/${bed.student.id}`}
                                  className="text-xs font-bold glass-text hover:text-blue-400 transition block truncate"
                                >
                                  {bed.student.fullName}
                                </Link>
                                <div className="flex items-center justify-between text-[10px] glass-muted">
                                  <span>{bed.student.studentId}</span>
                                  <Badge status={bed.student.latestPaymentStatus || 'PENDING'} size="sm" />
                                </div>
                                <div className="text-[10px] glass-muted flex items-center justify-between pt-1">
                                  <span>Joined: {formatDate(bed.student.joiningDate)}</span>
                                  <button
                                    onClick={() => {
                                      setActionError(null);
                                      setReleaseBedModal({ isOpen: true, bed });
                                    }}
                                    className="text-rose-400 hover:text-rose-300 font-bold hover:underline"
                                    title="Vacate Bed"
                                  >
                                    Vacate
                                  </button>
                                </div>
                              </div>
                            ) : isOccupied ? (
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-rose-300">Marked Full / Reserved</span>
                                <button
                                  type="button"
                                  onClick={() => handleToggleBedAvailability(bed)}
                                  className="inline-flex items-center px-2.5 py-1 glass-pill rounded-lg text-[10px] font-bold hover:text-emerald-400"
                                >
                                  Mark Available
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleBedAvailability(bed)}
                                  className="text-[10px] font-semibold glass-muted hover:text-rose-400 underline"
                                >
                                  Mark Full
                                </button>
                                <button
                                  onClick={() => {
                                    setActionError(null);
                                    setAssignBedModal({ isOpen: true, bed, room });
                                  }}
                                  className="inline-flex items-center space-x-1 px-2.5 py-1 glass-btn-emerald rounded-lg text-[10px] font-bold"
                                >
                                  <UserPlus className="w-3 h-3" />
                                  <span>Assign</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3 glass-inset border-t glass-divider text-[11px] glass-muted flex justify-between items-center">
                  <span>Standard Monthly Rent: {formatCurrency(defaultMonthlyFee)} / bed</span>
                  <span className="font-semibold glass-subtext">Capacity: {room.totalBeds} Students</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Room Modal */}
      <Modal
        isOpen={addRoomModal}
        onClose={() => setAddRoomModal(false)}
        title="Add New Hostel Room"
        subtitle="Configure room details and bed capacity. Beds will be auto-generated."
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          {actionError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{actionError}</div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Room Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. 105 or 303"
                value={roomForm.roomNumber}
                onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Floor *</label>
              <select
                value={roomForm.floor}
                onChange={(e) => setRoomForm({ ...roomForm, floor: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value={1}>Floor 1</option>
                <option value={2}>Floor 2</option>
                <option value={3}>Floor 3</option>
                <option value={4}>Floor 4</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Number of Beds *</label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={roomForm.totalBeds}
                  onChange={(e) => setRoomForm({ ...roomForm, totalBeds: parseInt(e.target.value, 10) || 1 })}
                  className="w-20 px-3 py-2 text-xs glass-input rounded-xl font-bold"
                />
                <select
                  value={roomForm.totalBeds}
                  onChange={(e) => setRoomForm({ ...roomForm, totalBeds: parseInt(e.target.value, 10) })}
                  className="flex-1 px-3 py-2 text-xs glass-input rounded-xl"
                >
                  <option value={1}>1 Bed (Single)</option>
                  <option value={2}>2 Beds (Double)</option>
                  <option value={3}>3 Beds (Triple)</option>
                  <option value={4}>4 Beds (Standard)</option>
                  <option value={6}>6 Beds (Dormitory)</option>
                  <option value={8}>8 Beds (Large Dorm)</option>
                  <option value={10}>10 Beds (Hall)</option>
                  <option value={12}>12 Beds (Large Hall)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Room Category</label>
              <select
                value={roomForm.roomType}
                onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="Standard Non-AC">Standard Non-AC</option>
                <option value="Deluxe Non-AC">Deluxe Non-AC (Balcony)</option>
                <option value="Premium AC">Premium Split AC</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Amenities Included</label>
            <input
              type="text"
              value={roomForm.amenities}
              onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Internal Notes</label>
            <textarea
              rows={2}
              value={roomForm.notes}
              onChange={(e) => setRoomForm({ ...roomForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              placeholder="e.g. Near staircase, renovated in August"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setAddRoomModal(false)}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Creating Room...' : 'Create Room & Generate Beds'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Room Modal */}
      <Modal
        isOpen={editRoomModal.isOpen}
        onClose={() => setEditRoomModal({ isOpen: false, room: null })}
        title={`Edit Room ${editRoomModal.room?.roomNumber || ''}`}
        subtitle="Update floor, room category, amenities, or internal notes"
      >
        <form onSubmit={handleUpdateRoom} className="space-y-4">
          {actionError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{actionError}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Floor</label>
              <select
                value={editRoomForm.floor}
                onChange={(e) => setEditRoomForm({ ...editRoomForm, floor: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value={1}>Floor 1</option>
                <option value={2}>Floor 2</option>
                <option value={3}>Floor 3</option>
                <option value={4}>Floor 4</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Bed Capacity</label>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={editRoomForm.totalBeds}
                onChange={(e) => setEditRoomForm({ ...editRoomForm, totalBeds: parseInt(e.target.value, 10) || 1 })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1">Room Category</label>
              <select
                value={editRoomForm.roomType}
                onChange={(e) => setEditRoomForm({ ...editRoomForm, roomType: e.target.value })}
                className="w-full px-3 py-2 text-xs glass-input rounded-xl"
              >
                <option value="Standard Non-AC">Standard Non-AC</option>
                <option value="Deluxe Non-AC">Deluxe Non-AC (Balcony)</option>
                <option value="Premium AC">Premium Split AC</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Amenities</label>
            <input
              type="text"
              value={editRoomForm.amenities}
              onChange={(e) => setEditRoomForm({ ...editRoomForm, amenities: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">Internal Notes</label>
            <textarea
              rows={2}
              value={editRoomForm.notes}
              onChange={(e) => setEditRoomForm({ ...editRoomForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setEditRoomModal({ isOpen: false, room: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-primary rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Room Updates'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Bed Modal */}
      <Modal
        isOpen={assignBedModal.isOpen}
        onClose={() => setAssignBedModal({ isOpen: false, bed: null, room: null })}
        title="Assign Bed to Resident"
        subtitle={`Room ${assignBedModal.room?.roomNumber} • ${assignBedModal.bed?.bedNumber}`}
      >
        <form onSubmit={handleAssignBed} className="space-y-4">
          {actionError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{actionError}</div>
          )}

          <div className="p-3 glass-tint-blue rounded-xl text-xs">
            <strong>Important Rule:</strong> Each bed belongs to strictly one student. Assigning an existing student transfers them to this bed.
          </div>

          <div>
            <label className="block text-xs font-bold glass-subtext mb-1">
              Select Resident to Assign *
            </label>
            <select
              required
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-xs glass-input rounded-xl"
            >
              <option value="">-- Choose a student --</option>
              {unassignedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentId}) - Current:{' '}
                  {s.roomNumber && s.roomNumber !== '—' ? `Room ${s.roomNumber}` : 'Unassigned'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end space-x-2 pt-3">
            <button
              type="button"
              onClick={() => setAssignBedModal({ isOpen: false, bed: null, room: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedStudentId}
              className="px-5 py-2 text-xs font-bold glass-btn-emerald rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Assigning...' : 'Confirm Bed Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Release Bed Modal */}
      <Modal
        isOpen={releaseBedModal.isOpen}
        onClose={() => setReleaseBedModal({ isOpen: false, bed: null })}
        title="Release & Vacate Bed"
        subtitle="Free this bed so it becomes available for new residents"
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{actionError}</div>
          )}
          <p className="text-xs glass-subtext leading-relaxed">
            Are you sure you want to vacate{' '}
            <strong className="glass-text">{releaseBedModal.bed?.bedNumber}</strong>?
            {releaseBedModal.bed?.student && (
              <span>
                {' '}
                Resident <strong className="glass-text">{releaseBedModal.bed.student.fullName}</strong> will be marked as having left the bed, and all their payment ledger records will be preserved.
              </span>
            )}
          </p>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setReleaseBedModal({ isOpen: false, bed: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleReleaseBed}
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-rose rounded-xl"
            >
              {submitting ? 'Vacating...' : 'Yes, Vacate Bed'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Room Modal */}
      <Modal
        isOpen={deleteRoomModal.isOpen}
        onClose={() => setDeleteRoomModal({ isOpen: false, room: null })}
        title="Delete Room"
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 glass-tint-rose rounded-xl text-xs font-semibold">{actionError}</div>
          )}
          <p className="text-xs glass-subtext">
            Are you sure you want to delete Room{' '}
            <strong className="glass-text">{deleteRoomModal.room?.roomNumber}</strong>? This will also remove its associated beds.
          </p>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteRoomModal({ isOpen: false, room: null })}
              className="px-4 py-2 text-xs font-bold glass-pill rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteRoom}
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold glass-btn-rose rounded-xl"
            >
              {submitting ? 'Deleting...' : 'Delete Room'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
