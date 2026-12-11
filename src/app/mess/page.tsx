'use client';

import React, { useEffect, useState } from 'react';
import {
  Utensils,
  Edit3,
  Star,
  Coffee,
  Sun,
  Sunset,
  Moon,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Loader2,
  StickyNote,
} from 'lucide-react';
import Modal from '@/components/common/Modal';

interface MealDay {
  id: string;
  dayOfWeek: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
  isSpecialDay: boolean;
  notes: string | null;
}

interface MessResponse {
  todayDayName: string;
  tomorrowDayName: string;
  todayMenu: MealDay | null;
  tomorrowMenu: MealDay | null;
  weeklyMenu: MealDay[];
}

export default function MessMenuPage() {
  const [data, setData] = useState<MessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingDay, setEditingDay] = useState<MealDay | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    breakfast: '',
    lunch: '',
    snacks: '',
    dinner: '',
    isSpecialDay: false,
    notes: '',
  });

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/mess');
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result);
      } else {
        setLoadError(result.error || 'Failed to load mess timetable.');
      }
    } catch {
      setLoadError('Network error while connecting to mess menu service.');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (day: MealDay) => {
    setEditingDay(day);
    setFormData({
      breakfast: day.breakfast,
      lunch: day.lunch,
      snacks: day.snacks,
      dinner: day.dinner,
      isSpecialDay: day.isSpecialDay,
      notes: day.notes || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDay) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/mess', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingDay.id,
          ...formData,
        }),
      });
      const result = await res.json();

      if (res.ok && result.success) {
        setEditingDay(null);
        setFeedback({ type: 'success', text: `${editingDay.dayOfWeek} menu updated across all portals.` });
        await fetchMenu();
      } else {
        setFeedback({ type: 'error', text: result.error || 'Failed to update meal schedule.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving meal changes.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="glass-card rounded-3xl h-24 animate-pulse" />
        <div className="glass-hero rounded-3xl h-56 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="glass-card rounded-3xl h-64 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl glass-tint-rose flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold glass-text">Unable to Load Mess Menu</h2>
        <p className="text-sm glass-muted">{loadError || 'Meal schedule data is currently unavailable.'}</p>
        <button
          type="button"
          onClick={fetchMenu}
          className="glass-btn-primary inline-flex items-center px-5 py-2.5 text-sm font-bold rounded-xl"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry Loading Menu
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-orange shadow-lg">
            <Utensils className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">Mess & Meal Timetable</h1>
            <p className="text-sm glass-muted mt-0.5">
              Weekly dining schedule for residents — changes reflect immediately on Student Portals.
            </p>
          </div>
        </div>
        {data.todayMenu && (
          <button
            type="button"
            onClick={() => openEditModal(data.todayMenu!)}
            className="glass-btn-primary inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-2xl"
          >
            <Edit3 className="w-4 h-4 mr-2" />
            Edit Today ({data.todayDayName})
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-center justify-between border ${
            feedback.type === 'success' ? 'glass-tint-emerald' : 'glass-tint-rose'
          }`}
        >
          <div className="flex items-center space-x-2.5 text-sm font-semibold">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold px-2 py-1">
            Dismiss
          </button>
        </div>
      )}

      {/* Today's Live Menu Hero */}
      {data.todayMenu && (
        <div className="glass-hero rounded-3xl p-6 sm:p-7 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-white/15 backdrop-blur-md text-white text-[11px] font-extrabold uppercase tracking-wider rounded-full border border-white/25">
                  Serving Today
                </span>
                {data.todayMenu.isSpecialDay && (
                  <span className="inline-flex items-center px-3 py-1 bg-amber-400/90 text-slate-950 text-[11px] font-extrabold rounded-full">
                    <Star className="w-3 h-3 mr-1 fill-slate-950" />
                    Special Feast Day
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mt-2">
                {data.todayDayName}&apos;s Dining Plan
              </h2>
              {data.todayMenu.notes && (
                <p className="text-xs text-cyan-100/90 mt-1 flex items-center">
                  <StickyNote className="w-3.5 h-3.5 mr-1.5" />
                  {data.todayMenu.notes}
                </p>
              )}
            </div>
            {data.tomorrowMenu && (
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-2.5 text-xs text-blue-50">
                <p className="uppercase tracking-wider font-bold text-[10px] text-cyan-200">
                  Tomorrow ({data.tomorrowDayName})
                </p>
                <p className="font-semibold mt-0.5 truncate max-w-xs">
                  Lunch: {data.tomorrowMenu.lunch}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <div className="flex items-center text-xs font-extrabold uppercase tracking-wider text-amber-200 mb-1.5">
                <Coffee className="w-4 h-4 mr-1.5" /> Breakfast
              </div>
              <p className="text-sm font-semibold text-white leading-snug">{data.todayMenu.breakfast}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <div className="flex items-center text-xs font-extrabold uppercase tracking-wider text-yellow-200 mb-1.5">
                <Sun className="w-4 h-4 mr-1.5" /> Lunch
              </div>
              <p className="text-sm font-semibold text-white leading-snug">{data.todayMenu.lunch}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <div className="flex items-center text-xs font-extrabold uppercase tracking-wider text-orange-200 mb-1.5">
                <Sunset className="w-4 h-4 mr-1.5" /> Evening Snacks
              </div>
              <p className="text-sm font-semibold text-white leading-snug">{data.todayMenu.snacks}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <div className="flex items-center text-xs font-extrabold uppercase tracking-wider text-cyan-200 mb-1.5">
                <Moon className="w-4 h-4 mr-1.5" /> Dinner
              </div>
              <p className="text-sm font-semibold text-white leading-snug">{data.todayMenu.dinner}</p>
            </div>
          </div>
        </div>
      )}

      {/* 7-Day Schedule Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {data.weeklyMenu.map((day) => {
          const isToday = day.dayOfWeek === data.todayDayName;
          return (
            <div
              key={day.id}
              className={`glass-card-hover rounded-3xl overflow-hidden flex flex-col ${
                isToday ? 'ring-2 ring-cyan-400/60' : ''
              }`}
            >
              <div className="px-5 py-3.5 border-b glass-divider glass-inset flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <h3 className="font-extrabold glass-text text-base">{day.dayOfWeek}</h3>
                  {isToday && (
                    <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-full glass-tint-blue">
                      Today
                    </span>
                  )}
                  {day.isSpecialDay && (
                    <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-full glass-tint-amber">
                      <Star className="w-3 h-3 mr-1" />
                      Special
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openEditModal(day)}
                  className="glass-pill p-2 rounded-xl text-cyan-400 hover:text-white transition-colors"
                  title={`Edit ${day.dayOfWeek} Menu`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 flex-1">
                <div className="glass-inset rounded-xl p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center">
                    <Coffee className="w-3.5 h-3.5 mr-1.5" /> Breakfast
                  </p>
                  <p className="text-sm glass-text font-medium mt-1">{day.breakfast}</p>
                </div>

                <div className="glass-inset rounded-xl p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-yellow-400 flex items-center">
                    <Sun className="w-3.5 h-3.5 mr-1.5" /> Lunch
                  </p>
                  <p className="text-sm glass-text font-medium mt-1">{day.lunch}</p>
                </div>

                <div className="glass-inset rounded-xl p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400 flex items-center">
                    <Sunset className="w-3.5 h-3.5 mr-1.5" /> Snacks
                  </p>
                  <p className="text-sm glass-text font-medium mt-1">{day.snacks}</p>
                </div>

                <div className="glass-inset rounded-xl p-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400 flex items-center">
                    <Moon className="w-3.5 h-3.5 mr-1.5" /> Dinner
                  </p>
                  <p className="text-sm glass-text font-medium mt-1">{day.dinner}</p>
                </div>

                {day.notes && (
                  <div className="glass-tint-blue rounded-xl px-3 py-2 text-xs font-medium flex items-start space-x-2">
                    <StickyNote className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{day.notes}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingDay}
        onClose={() => setEditingDay(null)}
        title={`Edit ${editingDay?.dayOfWeek || ''} Menu`}
        subtitle="Update items served and any special mess advisories"
        maxWidth="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Breakfast (7:30 AM – 9:30 AM) *
            </label>
            <input
              required
              type="text"
              value={formData.breakfast}
              onChange={(e) => setFormData({ ...formData, breakfast: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Lunch (12:30 PM – 2:30 PM) *
            </label>
            <input
              required
              type="text"
              value={formData.lunch}
              onChange={(e) => setFormData({ ...formData, lunch: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Evening Snacks (4:30 PM – 5:30 PM) *
            </label>
            <input
              required
              type="text"
              value={formData.snacks}
              onChange={(e) => setFormData({ ...formData, snacks: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Dinner (8:00 PM – 9:45 PM) *
            </label>
            <input
              required
              type="text"
              value={formData.dinner}
              onChange={(e) => setFormData({ ...formData, dinner: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider glass-muted mb-1.5">
              Dining Notes / Timings Note
            </label>
            <input
              type="text"
              placeholder="e.g. Sweet dish served with dinner / Jain counter open"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="glass-input w-full px-3.5 py-2.5 text-sm rounded-xl outline-none"
            />
          </div>

          <label className="glass-inset rounded-xl p-3.5 flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isSpecialDay}
              onChange={(e) => setFormData({ ...formData, isSpecialDay: e.target.checked })}
              className="w-4 h-4 rounded accent-amber-500"
            />
            <div>
              <p className="text-sm font-bold glass-text">Mark as Special Feast Day</p>
              <p className="text-xs glass-muted">Highlights this day with a golden badge on all dashboards</p>
            </div>
          </label>

          <div className="pt-3 border-t glass-divider flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setEditingDay(null)}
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
                'Save Menu Changes'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
