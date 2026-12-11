'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Edit3,
  Save,
  X,
  Phone,
  Clock,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Loader2,
  Mail,
} from 'lucide-react';

interface HostelSettingsData {
  hostelName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  feeDueDay: number;
  rulesText: string;
}

export default function RulesPage() {
  const [settings, setSettings] = useState<HostelSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [draftRules, setDraftRules] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (res.ok && data.success && data.settings) {
        setSettings(data.settings);
        setDraftRules(data.settings.rulesText || '');
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to load hostel regulations.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while fetching rules.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRules = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rulesText: draftRules }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSettings(data.settings);
        setIsEditing(false);
        setFeedback({ type: 'success', text: 'Hostel Code of Conduct saved and synced to all Student Portals.' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to save rules.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving regulations.' });
    } finally {
      setSaving(false);
    }
  };

  const ruleLines = (settings?.rulesText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-rose shadow-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">Rules & Code of Conduct</h1>
            <p className="text-sm glass-muted mt-0.5">
              Official residential charter, curfew timings, and disciplinary guidelines.
            </p>
          </div>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={() => {
              setDraftRules(settings?.rulesText || '');
              setIsEditing(true);
            }}
            className="glass-btn-primary inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-2xl"
          >
            <Edit3 className="w-4 h-4 mr-2" />
            Edit Code of Conduct
          </button>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="glass-pill inline-flex items-center px-4 py-2 text-sm font-bold rounded-xl"
            >
              <X className="w-4 h-4 mr-1.5" />
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveRules}
              className="glass-btn-emerald inline-flex items-center px-5 py-2 text-sm font-bold rounded-xl disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Publish Rules
                </>
              )}
            </button>
          </div>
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

      {/* Quick Policy Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 flex items-start space-x-3.5">
          <div className="p-2.5 rounded-xl glass-tint-amber shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold glass-text">Gate Curfew</h3>
            <p className="text-xs glass-subtext mt-1 leading-relaxed">
              Main gate closes at 10:30 PM daily. Written warden permission is required for late academic/travel returns.
            </p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-start space-x-3.5">
          <div className="p-2.5 rounded-xl glass-tint-blue shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold glass-text">Fee Settlement Window</h3>
            <p className="text-xs glass-subtext mt-1 leading-relaxed">
              Monthly fees are due by day <strong className="glass-text">{settings?.feeDueDay ?? 5}</strong> of each
              month via verified UPI or cash desk.
            </p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-start space-x-3.5">
          <div className="p-2.5 rounded-xl glass-tint-rose shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold glass-text">Zero-Tolerance Policy</h3>
            <p className="text-xs glass-subtext mt-1 leading-relaxed">
              Ragging, alcohol, smoking, and unauthorized overnight guests result in immediate expulsion.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content + Helpline Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-3xl p-6">
          <div className="flex items-center space-x-2 mb-4 pb-3 border-b glass-divider">
            <BookOpen className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-extrabold glass-text">Official Resident Guidelines</h2>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass-inset rounded-xl h-12 animate-pulse" />
              ))}
            </div>
          ) : isEditing ? (
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider glass-muted">
                Enter one regulation per line
              </label>
              <textarea
                rows={12}
                value={draftRules}
                onChange={(e) => setDraftRules(e.target.value)}
                placeholder="Write clear, numbered hostel rules here..."
                className="glass-input w-full p-4 text-sm rounded-2xl outline-none leading-relaxed font-medium"
              />
            </div>
          ) : ruleLines.length === 0 ? (
            <p className="text-sm glass-muted py-6">No custom hostel rules configured yet.</p>
          ) : (
            <div className="space-y-3">
              {ruleLines.map((line, index) => (
                <div key={index} className="glass-inset rounded-2xl p-4 flex items-start space-x-3">
                  <span className="w-6 h-6 rounded-full glass-tint-blue text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <p className="text-sm glass-text leading-relaxed font-medium">{line.replace(/^\d+[\.)]\s*/, '')}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Hostel Desk Card */}
        <div className="space-y-4">
          <div className="glass-hero rounded-3xl p-6 space-y-4">
            <div>
              <span className="px-2.5 py-1 bg-white/15 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-cyan-100">
                Warden & Emergency Desk
              </span>
              <h3 className="text-xl font-black text-white mt-2">{settings?.hostelName || 'Abhishek Boys Hostel'}</h3>
              {settings?.address && <p className="text-xs text-blue-100/90 mt-1">{settings.address}</p>}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/15">
              <div className="bg-white/10 rounded-xl p-3 flex items-center space-x-3">
                <Phone className="w-4 h-4 text-emerald-300 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">24/7 Warden Helpline</p>
                  <p className="text-sm font-extrabold text-white">{settings?.phone || 'Configure in Settings'}</p>
                </div>
              </div>

              {settings?.email && (
                <div className="bg-white/10 rounded-xl p-3 flex items-center space-x-3">
                  <Mail className="w-4 h-4 text-cyan-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Official Email</p>
                    <p className="text-sm font-bold text-white truncate">{settings.email}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider glass-muted">Emergency Quick Numbers</h4>
            <div className="glass-inset rounded-xl p-3 flex justify-between text-xs">
              <span className="glass-subtext font-medium">Police Emergency</span>
              <span className="font-extrabold glass-text">112 / 100</span>
            </div>
            <div className="glass-inset rounded-xl p-3 flex justify-between text-xs">
              <span className="glass-subtext font-medium">Medical Ambulance</span>
              <span className="font-extrabold glass-text">108</span>
            </div>
            <div className="glass-inset rounded-xl p-3 flex justify-between text-xs">
              <span className="glass-subtext font-medium">Anti-Ragging Helpline</span>
              <span className="font-extrabold glass-text">1800-180-5522</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
