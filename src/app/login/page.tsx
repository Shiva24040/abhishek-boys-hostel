'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  BedDouble,
  GraduationCap,
  Shield,
  FileCheck2,
  UserPlus,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { saveClientSession } from '@/lib/hostelStore';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialPortal = searchParams.get('portal') === 'admin' ? 'admin' : 'student';
  const [selectedPortal, setSelectedPortal] = useState<'student' | 'admin'>(initialPortal);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const p = searchParams.get('portal');
    if (p === 'admin' || p === 'student') {
      setSelectedPortal(p);
    }

    const errorParam = searchParams.get('error');
    if (errorParam === 'account_deactivated') {
      setError('This account has been deactivated. Please contact hostel administration.');
    } else if (errorParam === 'admin_access_denied') {
      setError('Access denied: This account does not have Administrator privileges. Switch to Student Portal.');
    }
  }, [searchParams]);

  const performLogin = async (loginId: string, loginPass: string, portal: 'student' | 'admin') => {
    setError('');
    const cleanIdentifier = loginId.trim();
    if (!cleanIdentifier || !loginPass) {
      setError('Please enter your registered email or username and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: cleanIdentifier,
          password: loginPass,
          rememberMe,
          portal,
        }),
      });

      const data = await res.json();

      if (data.success) {
        if (data.user) {
          saveClientSession({
            ...data.user,
            isDemoMode: Boolean(data.isDemoMode),
          });
        }
        const redirectParam = searchParams.get('redirect');
        if (redirectParam && !redirectParam.startsWith('/login') && !redirectParam.startsWith('/signup')) {
          router.push(redirectParam);
        } else {
          router.push(data.redirectTo || (portal === 'admin' ? '/admin-dashboard' : '/student-dashboard'));
        }
      } else {
        setError(data.error || 'Invalid credentials. Please check your registered details.');
      }
    } catch {
      setError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(identifier, password, selectedPortal);
  };

  const handleDemoFillAndLogin = async () => {
    if (selectedPortal === 'student') {
      setIdentifier('ravi.kumar@gmail.com');
      setPassword('StudentPassword@2026');
      await performLogin('ravi.kumar@gmail.com', 'StudentPassword@2026', 'student');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative font-sans">
      <div className="fixed top-4 left-4 z-20">
        <Link
          href="/"
          className="glass-pill inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold glass-text hover:border-blue-400/50 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Hostel Home</span>
        </Link>
      </div>

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 mt-8 sm:mt-0">
        {/* Hostel Branding Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white p-1.5 shadow-[0_14px_34px_-8px_rgba(59,130,246,0.65)] border border-white/40 mb-3.5 group transform hover:scale-105 transition-transform duration-300 overflow-hidden">
            <img
              src="/images/hostel-logo.jpg"
              alt="Abhishek Boys Hostel"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>

          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full glass-tint-blue text-[11px] font-bold uppercase tracking-widest mb-2 backdrop-blur-md">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>Your Home Away From Home</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black glass-text tracking-tight">
            Abhishek Boys Hostel
          </h1>
          <p className="text-xs glass-muted mt-1 max-w-sm mx-auto">
            Meerpet Chowrasta / X Road, Hyderabad • Sign in to access room details, fees, and notices.
          </p>
        </div>

        {/* Auth Action Switcher (Sign In vs Register) */}
        <div className="glass-card p-1.5 rounded-2xl mb-3 flex items-center gap-1.5">
          <div className="flex-1 py-2 px-3 rounded-xl text-xs font-bold glass-pill-active text-center">
            Sign In
          </div>
          <Link
            href="/signup"
            className="flex-1 py-2 px-3 rounded-xl text-xs font-bold glass-pill border-transparent text-center inline-flex items-center justify-center space-x-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register</span>
          </Link>
        </div>

        {/* Portal Switcher Tabs */}
        <div className="glass-card p-1.5 rounded-2xl mb-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedPortal('student');
              setError('');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
              selectedPortal === 'student' ? 'glass-pill-active' : 'glass-pill border-transparent'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedPortal('admin');
              setError('');
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
              selectedPortal === 'admin'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-[0_8px_20px_-6px_rgba(124,58,237,0.65)] border border-white/25'
                : 'glass-pill border-transparent'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Admin Portal</span>
          </button>
        </div>

        {/* Feature Badges */}
        <div className="grid grid-cols-3 gap-2 mb-4 text-[10px] glass-subtext font-semibold text-center">
          <div className="glass-inset rounded-xl py-1.5 px-2 flex items-center justify-center space-x-1">
            <BedDouble className="w-3 h-3 text-blue-400" />
            <span className="truncate">Rooms & Beds</span>
          </div>
          <div className="glass-inset rounded-xl py-1.5 px-2 flex items-center justify-center space-x-1">
            <FileCheck2 className="w-3 h-3 text-emerald-400" />
            <span className="truncate">UPI Fee Pay</span>
          </div>
          <div className="glass-inset rounded-xl py-1.5 px-2 flex items-center justify-center space-x-1">
            <ShieldCheck className="w-3 h-3 text-amber-400" />
            <span className="truncate">24/7 Security</span>
          </div>
        </div>

        {/* Main Glassius Card */}
        <div className="glass-card py-7 px-6 sm:px-8 rounded-3xl relative">
          <div className="flex items-center justify-between pb-4 mb-5 border-b glass-divider">
            <div>
              <span className="text-xs font-bold glass-text block">
                {selectedPortal === 'admin' ? 'Hostel Administration Login' : 'Resident Student Sign-In'}
              </span>
              <span className="text-[11px] glass-muted block">
                {selectedPortal === 'admin'
                  ? 'Authorized Wardens & Management Staff only'
                  : 'Access your personal room, fees & notices'}
              </span>
            </div>
            <span
              className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                selectedPortal === 'admin' ? 'glass-tint-purple' : 'glass-tint-blue'
              }`}
            >
              {selectedPortal === 'admin' ? 'Admin' : 'Student'}
            </span>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl glass-tint-rose text-xs flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold glass-subtext mb-1.5">
                Email Address or Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder={
                    selectedPortal === 'admin'
                      ? 'Enter administrator email or username'
                      : 'Enter your registered email or username'
                  }
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-3 glass-input rounded-2xl text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold glass-subtext">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 glass-input rounded-2xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center glass-muted hover:text-blue-400 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-white/20 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-xs glass-muted">Keep me signed in</span>
              </label>

              {selectedPortal === 'student' && (
                <button
                  type="button"
                  onClick={handleDemoFillAndLogin}
                  disabled={loading}
                  className="inline-flex items-center space-x-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 transition"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Quick Student Demo</span>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 text-white text-xs font-bold rounded-2xl transition-all flex items-center justify-center space-x-2 disabled:opacity-50 ${
                selectedPortal === 'admin'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-[0_10px_24px_-6px_rgba(124,58,237,0.55)] border border-white/25'
                  : 'glass-btn-primary'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to {selectedPortal === 'admin' ? 'Admin Portal' : 'Student Portal'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-5 text-center">
          <p className="text-xs glass-muted">
            Don&apos;t have an account?{' '}
            <Link
              href="/signup"
              className="font-bold text-blue-400 hover:text-blue-300 underline decoration-blue-500/40 transition-colors"
            >
              Register Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
