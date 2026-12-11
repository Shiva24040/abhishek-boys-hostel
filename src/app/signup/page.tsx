'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Lock,
  Mail,
  User,
  AtSign,
  GraduationCap,
  BookOpen,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  LogIn,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_.-]{3,24}$/;

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
    collegeName: '',
    course: '',
    year: '1st Year',
  });

  const [showAcademic, setShowAcademic] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const phoneParam = searchParams.get('phone');
    if (phoneParam) {
      const digits = phoneParam.replace(/\D/g, '').slice(-10);
      if (digits) setForm((prev) => ({ ...prev, phone: digits }));
    }
  }, [searchParams]);

  const calculatePasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const strength = calculatePasswordStrength(form.password);
  const strengthLabels = ['Too Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = form.fullName.trim();
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanUsername = form.username.trim().toLowerCase();
    const digitsPhone = form.phone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setError('Full Name must be at least 2 characters long.');
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (digitsPhone.length !== 10 || !/^[6-9]\d{9}$/.test(digitsPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    if (!USERNAME_REGEX.test(cleanUsername) || !/[a-z]/.test(cleanUsername)) {
      setError('Username must be 3–24 characters (letters, numbers, . _ -) and include at least one letter.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          fullName: cleanName,
          email: cleanEmail,
          username: cleanUsername,
          phone: digitsPhone,
        }),
      });

      const data = await res.json();

      if (data.success) {
        router.push(data.redirectTo || '/student-dashboard');
      } else {
        setError(data.error || 'Registration failed. Please check your details.');
      }
    } catch {
      setError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="text-center space-y-2 mb-5">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white p-1 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.65)] border border-white/40 mb-1 overflow-hidden">
            <img
              src="/images/hostel-logo.jpg"
              alt="Abhishek Boys Hostel"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <h1 className="text-2xl font-black glass-text tracking-tight">Abhishek Boys Hostel</h1>
          <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">
            Local Account Registration
          </p>
        </div>

        {/* Auth Action Switcher (Sign In vs Register) */}
        <div className="glass-card p-1.5 rounded-2xl mb-4 flex items-center gap-1.5">
          <Link
            href="/login"
            className="flex-1 py-2 px-3 rounded-xl text-xs font-bold glass-pill border-transparent text-center inline-flex items-center justify-center space-x-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </Link>
          <div className="flex-1 py-2 px-3 rounded-xl text-xs font-bold glass-pill-active text-center">
            Register
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="mb-5 pb-4 border-b glass-divider">
            <h2 className="text-base font-bold glass-text">Create Student Account</h2>
            <p className="text-[11px] glass-muted mt-0.5">
              Register your resident account with your email and mobile number below.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 glass-tint-rose text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1.5">Full Name *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-2.5 glass-input rounded-2xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">Email Address *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">Username *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                    <AtSign className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={form.username}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''),
                      })
                    }
                    placeholder="choose_username"
                    className="w-full pl-10 pr-3.5 py-2.5 glass-input rounded-2xl text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold glass-subtext mb-1.5">Mobile Number (+91) *</label>
              <div className="relative flex rounded-2xl glass-input overflow-hidden">
                <span className="inline-flex items-center px-3 text-xs font-bold glass-inset border-r glass-divider select-none">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 bg-transparent text-xs glass-text focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">
                  Password (Min 8 chars) *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 glass-input rounded-2xl text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center glass-muted hover:text-blue-400"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">
                  Confirm Password *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 glass-input rounded-2xl text-xs"
                  />
                </div>
              </div>
            </div>

            {form.password && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="glass-muted">Password strength:</span>
                  <span className="font-bold glass-subtext">{strengthLabels[strength - 1] || 'Too Weak'}</span>
                </div>
                <div className="grid grid-cols-4 gap-1 h-1.5 w-full glass-inset rounded-full overflow-hidden">
                  {[0, 1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`h-full transition-all ${
                        step < strength ? strengthColors[strength - 1] : 'bg-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Optional Academic Details Accordion */}
            <div className="glass-inset rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAcademic(!showAcademic)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold glass-subtext hover:glass-text"
              >
                <span>College & Course Details (Optional)</span>
                {showAcademic ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showAcademic && (
                <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t glass-divider">
                  <div>
                    <label className="block text-[11px] font-bold glass-muted mb-1">College / University</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none glass-muted">
                        <GraduationCap className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="text"
                        value={form.collegeName}
                        onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                        placeholder="College or university name"
                        className="w-full pl-8 pr-3 py-2 glass-input rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold glass-muted mb-1">Course</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none glass-muted">
                          <BookOpen className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type="text"
                          value={form.course}
                          onChange={(e) => setForm({ ...form, course: e.target.value })}
                          placeholder="e.g. B.Tech, BBA"
                          className="w-full pl-8 pr-3 py-2 glass-input rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold glass-muted mb-1">Year</label>
                      <select
                        value={form.year}
                        onChange={(e) => setForm({ ...form, year: e.target.value })}
                        className="w-full px-3 py-2 glass-input rounded-xl text-xs"
                      >
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                        <option value="Postgraduate">Postgraduate</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Register Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-5 text-center">
          <p className="text-xs glass-muted">
            Already registered?{' '}
            <Link
              href="/login"
              className="font-bold text-blue-400 hover:text-blue-300 underline decoration-blue-500/40 transition-colors"
            >
              Sign In here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <SignupForm />
    </React.Suspense>
  );
}
