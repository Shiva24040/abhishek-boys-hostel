'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
        setMessage(data.message || 'If an account exists, password reset instructions have been generated.');
        if (data.resetLink) {
          setResetLink(data.resetLink);
        }
      } else {
        setError(data.error || 'Failed to process request.');
      }
    } catch {
      setError('Network connection error. Please try again.');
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
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black glass-text tracking-tight uppercase">
            ABHISHEK BOYS HOSTEL
          </h1>
          <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">
            Password Recovery
          </p>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold glass-text">Forgot Password?</h2>
            <p className="text-xs glass-muted mt-1">
              Enter your registered email address or phone number to receive secure reset instructions.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 glass-tint-rose text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {submitted ? (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 glass-tint-emerald text-xs rounded-2xl flex items-start space-x-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold glass-text">Instructions Generated</div>
                  <div className="text-[11px] opacity-90 leading-relaxed">{message}</div>
                </div>
              </div>

              {resetLink && (
                <div className="p-3 glass-tint-blue rounded-2xl text-xs space-y-2">
                  <div className="font-bold text-[11px]">Development Quick Reset Link:</div>
                  <Link
                    href={resetLink}
                    className="block text-xs font-bold glass-text underline break-all hover:text-blue-400"
                  >
                    Click here to reset your password →
                  </Link>
                </div>
              )}

              <Link
                href="/login"
                className="w-full mt-4 py-3 px-4 glass-pill text-xs font-bold rounded-2xl flex items-center justify-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Login</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold glass-subtext mb-1.5">
                  Registered Email or Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="student@example.com or 9876543210"
                    className="w-full pl-10 pr-4 py-3 glass-input rounded-2xl text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{loading ? 'Submitting...' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <Link
                  href="/login"
                  className="text-xs font-bold glass-muted hover:text-blue-400 inline-flex items-center space-x-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
