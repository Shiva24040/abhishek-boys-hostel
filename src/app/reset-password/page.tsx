'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';

function ResetPasswordForm() {
  const searchParams = useSearchParams();

  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const tokenParam = searchParams.get('token') || '';
    const emailParam = searchParams.get('email') || '';
    setToken(tokenParam);
    setEmail(emailParam);
    if (!tokenParam || !emailParam) {
      setError('Missing or invalid reset link parameters. Please request a new password reset link.');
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

  const strength = calculatePasswordStrength(newPassword);
  const strengthLabels = ['Too Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          email,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.error || 'Failed to reset password.');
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
            Set New Password
          </p>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          {success ? (
            <div className="space-y-4 text-center animate-in fade-in">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full glass-tint-emerald mb-2">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold glass-text">Password Reset Complete</h2>
              <p className="text-xs glass-subtext leading-relaxed">
                Your password has been successfully updated. You can now log in using your new credentials.
              </p>
              <Link
                href="/login"
                className="w-full mt-4 py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2"
              >
                <span>Proceed to Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold glass-text">Enter New Password</h2>
                <p className="text-xs glass-muted mt-1">
                  Resetting credentials for <span className="glass-text font-mono">{email || 'your account'}</span>.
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
                  <label className="block text-xs font-bold glass-subtext mb-1.5">
                    New Password (Min 8 chars)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 glass-input rounded-2xl text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center glass-muted hover:text-blue-400"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold glass-subtext mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none glass-muted">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-3 glass-input rounded-2xl text-xs"
                    />
                  </div>
                </div>

                {newPassword && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="glass-muted">Strength:</span>
                      <span className="font-bold glass-subtext">
                        {strengthLabels[strength - 1] || 'Too Weak'}
                      </span>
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

                <button
                  type="submit"
                  disabled={loading || !token || !email}
                  className="w-full mt-2 py-3.5 px-4 glass-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ResetPasswordForm />
    </React.Suspense>
  );
}
