'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Phone,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function VerifyPhonePage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [configNotice, setConfigNotice] = useState<{
    isUnconfigured: boolean;
    message?: string;
    hint?: string;
  }>({
    isUnconfigured: false,
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setInfoMessage('');
    setConfigNotice({ isUnconfigured: false });

    const rawDigits = phone.replace(/\D/g, '');
    if (rawDigits.length < 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });

      const data = await res.json();

      if (data.success) {
        setOtpSent(true);
        setCooldown(data.cooldownSeconds || 60);
        setInfoMessage(data.message || `OTP dispatched to +91 ${rawDigits.slice(-10)}`);
      } else {
        if (data.configured === false) {
          if (data.hint) setOtpSent(true);
          setConfigNotice({
            isUnconfigured: true,
            message: data.message,
            hint: data.hint,
          });
        } else {
          setError(data.error || 'Failed to send OTP.');
        }
      }
    } catch {
      setError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (otp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp: otp.trim() }),
      });

      const data = await res.json();

      if (data.success) {
        if (data.user) {
          router.push(data.redirectTo || '/student');
        } else {
          setInfoMessage('Phone verified successfully! Redirecting to complete registration...');
          setTimeout(() => {
            router.push(`/signup?phone=${encodeURIComponent(data.phone || phone)}`);
          }, 1200);
        }
      } else {
        setError(data.error || 'Verification failed. Please check the code.');
      }
    } catch {
      setError('Network error during verification. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="text-center space-y-2 mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.65)] border border-white/25 text-white mb-2">
            <Phone className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black glass-text tracking-tight uppercase">
            ABHISHEK BOYS HOSTEL
          </h1>
          <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">
            Mobile OTP Authentication
          </p>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold glass-text">
              {otpSent ? 'Enter Verification Code' : 'Verify Mobile Number'}
            </h2>
            <p className="text-xs glass-muted mt-1">
              {otpSent
                ? `Enter the 6-digit OTP sent to +91 ${phone.replace(/\D/g, '').slice(-10)}`
                : 'Enter your Indian mobile number to sign in or verify your account.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 glass-tint-rose text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {infoMessage && (
            <div className="mb-5 p-3.5 glass-tint-emerald text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{infoMessage}</div>
            </div>
          )}

          {configNotice.isUnconfigured && (
            <div className="mb-5 p-3.5 glass-tint-amber text-xs rounded-2xl space-y-2 animate-in fade-in">
              <div className="font-bold flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>SMS Gateway Configuration</span>
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">{configNotice.message}</p>
              {configNotice.hint && (
                <div className="p-2.5 glass-inset rounded-xl font-mono text-[11px] font-bold">
                  {configNotice.hint}
                </div>
              )}
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">
                  Indian Mobile Number (+91)
                </label>
                <div className="relative flex rounded-2xl glass-input overflow-hidden">
                  <span className="inline-flex items-center px-3.5 text-xs font-bold glass-inset border-r glass-divider select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98765 43210"
                    className="w-full px-4 py-3 bg-transparent text-xs glass-text focus:outline-none"
                  />
                </div>
                <span className="text-[10px] glass-muted mt-1 block">
                  Enter 10-digit number without country code.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{loading ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">6-Digit OTP Code</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="w-full px-4 py-3 glass-input rounded-2xl text-center text-lg tracking-[0.3em] font-mono font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="glass-muted hover:text-blue-400"
                >
                  Change Number
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleSendOtp()}
                  className="text-blue-400 hover:text-blue-300 font-bold disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t glass-divider mt-6 text-center">
            <Link
              href="/login"
              className="text-xs font-bold glass-muted hover:text-blue-400 inline-flex items-center space-x-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
