'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search,
  Bell,
  Building2,
  Menu,
  Shield,
  GraduationCap,
  CheckCheck,
  ChevronDown,
  LogOut,
  Settings,
  Users,
  Megaphone,
  CreditCard,
} from 'lucide-react';
import { UserRole } from '@/lib/types';
import GlobalSearchModal from '../common/GlobalSearchModal';
import ThemeToggle from './ThemeToggle';
import { clearClientSession } from '@/lib/hostelStore';

interface NavbarProps {
  onToggleSidebar: () => void;
}

export default function Navbar({ onToggleSidebar }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [userName, setUserName] = useState('Account');
  const [userUsername, setUserUsername] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isPortalMenuOpen, setIsPortalMenuOpen] = useState(false);

  useEffect(() => {
    fetchSession();
    fetchNotifications();
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && data.user) {
        setRole(data.user.role);
        setUserName(data.user.name);
        setUserUsername(data.user.username || '');
        setUserEmail(data.user.email);
        setUserAvatar(data.user.avatar || null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    clearClientSession();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    }
    window.location.href = '/login';
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', { method: 'PUT' });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const resolveNotificationLink = (link?: string | null) => {
    if (!link) return '/admin';
    if (link === '/payments') return '/fees';
    return link;
  };

  const handleNotificationClick = async (n: any) => {
    setIsNotifOpen(false);
    if (!n.isRead) {
      try {
        await fetch('/api/notifications', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: n.id }),
        });
        setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {}
    }
    if (n.link) {
      router.push(resolveNotificationLink(n.link));
    }
  };

  const isAdminUser = role === 'ADMIN' || role === 'WARDEN';

  return (
    <>
      <header className="sticky top-0 z-40 glass-nav px-4 sm:px-6 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Clickable Logo + Branding toggles Side Tabs */}
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="flex items-center space-x-2.5 text-left group cursor-pointer rounded-2xl p-1 pr-2.5 hover:bg-white/[0.06] transition focus:outline-none"
              aria-label="Toggle side tabs"
              title="Click logo to open / close side tabs"
            >
              <div className="w-10 h-10 rounded-2xl bg-white p-0.5 flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(37,99,235,0.5)] border border-white/40 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                <img
                  src="/images/hostel-logo.jpg"
                  alt="Abhishek Boys Hostel"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-black tracking-tight glass-text uppercase group-hover:text-cyan-300 transition-colors">
                  Abhishek Boys Hostel
                </div>
                <div className="text-[11px] font-medium glass-muted">
                  Click logo to toggle menu
                </div>
              </div>
            </button>
          </div>

          {/* Center: Global Search Bar trigger */}
          <div className="flex-1 max-w-md hidden md:block">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-2 text-sm glass-input rounded-2xl transition hover:border-blue-400/50"
            >
              <span className="flex items-center space-x-2">
                <Search className="w-4 h-4 glass-muted" />
                <span className="text-xs glass-muted">Search students, rooms, beds...</span>
              </span>
              <kbd className="text-[10px] uppercase font-bold glass-pill px-2 py-0.5 rounded-lg">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Right: Theme Switcher, Actions & User Profile */}
          <div className="flex items-center space-x-2 sm:space-x-2.5">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="md:hidden p-2 glass-pill rounded-xl"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <ThemeToggle compact={false} />

            {/* Portal Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsPortalMenuOpen(!isPortalMenuOpen);
                  setIsNotifOpen(false);
                  setIsUserMenuOpen(false);
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 glass-pill text-xs font-bold rounded-xl"
                title="Portal Info & Switch"
              >
                <Shield className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Portals</span>
                <ChevronDown className="w-3 h-3 glass-muted" />
              </button>

              {isPortalMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 glass-dropdown rounded-3xl p-2.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-2 border-b glass-divider flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider glass-muted">
                      Hostel Portals
                    </span>
                    <span className="text-[10px] font-bold text-blue-400">ABHISHEK</span>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <Link
                      href="/admin"
                      onClick={() => setIsPortalMenuOpen(false)}
                      className="flex items-start space-x-3 p-2.5 rounded-2xl glass-inset hover:border-blue-400/50 transition group"
                    >
                      <div className="p-2 glass-tint-blue rounded-xl">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-xs glass-text group-hover:text-blue-400 transition">
                          Admin Portal
                        </div>
                        <div className="text-[11px] glass-muted">
                          Hostel administration, rooms, fees & ledgers
                        </div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={async () => {
                        setIsPortalMenuOpen(false);
                        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
                        window.location.href = '/login?portal=student';
                      }}
                      className="w-full text-left flex items-start space-x-3 p-2.5 rounded-2xl glass-inset hover:border-emerald-400/50 transition group"
                    >
                      <div className="p-2 glass-tint-emerald rounded-xl">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-xs glass-text group-hover:text-emerald-400 transition">
                          Switch to Student Login
                        </div>
                        <div className="text-[11px] glass-muted">
                          Sign out and open Resident Student Portal
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  setIsPortalMenuOpen(false);
                  setIsUserMenuOpen(false);
                }}
                className="relative p-2 glass-pill rounded-full transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-md ring-2 ring-slate-950/60">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-dropdown rounded-3xl overflow-hidden z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between px-4 py-3 border-b glass-divider glass-inset">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold glass-text text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full glass-tint-rose font-semibold">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1 font-semibold"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y glass-divider">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center glass-muted text-xs">
                        No notifications at this time
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full p-3.5 hover:bg-white/[0.06] transition text-left block ${
                            !n.isRead ? 'bg-blue-500/10' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold glass-text">{n.title}</span>
                            <span className="text-[10px] glass-muted whitespace-nowrap">
                              {new Date(n.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs glass-subtext mt-1 leading-relaxed">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative pl-2 border-l glass-divider">
              <button
                onClick={() => {
                  setIsUserMenuOpen(!isUserMenuOpen);
                  setIsNotifOpen(false);
                  setIsPortalMenuOpen(false);
                }}
                className="flex items-center space-x-2 p-1 rounded-2xl glass-pill transition"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold flex items-center justify-center text-xs shadow-sm overflow-hidden border border-white/25">
                  {userAvatar ? (
                    <img src={userAvatar} alt={userName} className="w-full h-full object-cover" />
                  ) : (
                    userName.charAt(0)
                  )}
                </div>
                <div className="hidden xl:block text-left text-xs pr-1">
                  <div className="font-bold glass-text leading-tight">{userName.split(' ')[0]}</div>
                  <div className="text-[10px] glass-muted font-semibold">{role || 'PORTAL'}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 glass-muted mr-1" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 glass-dropdown rounded-3xl py-2 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-4 py-2.5 border-b glass-divider">
                    <div className="font-bold glass-text text-xs truncate">{userName}</div>
                    {userUsername && (
                      <div className="text-[11px] font-mono text-cyan-400 truncate">@{userUsername}</div>
                    )}
                    <div className="text-[11px] glass-muted font-mono truncate">{userEmail}</div>
                    <div className="mt-1.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider glass-tint-blue">
                        {role || 'USER'} Access
                      </span>
                    </div>
                  </div>

                  <div className="py-1">
                    {isAdminUser && (
                      <>
                        <Link
                          href="/notices"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center space-x-2.5 px-4 py-2 text-xs glass-subtext hover:bg-white/[0.08] transition"
                        >
                          <Megaphone className="w-4 h-4 text-amber-400" />
                          <span>Hostel Notices</span>
                        </Link>
                        <Link
                          href="/settings?tab=payment"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center space-x-2.5 px-4 py-2 text-xs glass-subtext hover:bg-white/[0.08] transition"
                        >
                          <CreditCard className="w-4 h-4 text-emerald-400" />
                          <span>Fee Payment Settings</span>
                        </Link>
                        <Link
                          href="/settings?tab=users"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center space-x-2.5 px-4 py-2 text-xs glass-subtext hover:bg-white/[0.08] transition"
                        >
                          <Users className="w-4 h-4 text-indigo-400" />
                          <span>User Management</span>
                        </Link>
                      </>
                    )}

                    <Link
                      href="/settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center space-x-2.5 px-4 py-2 text-xs glass-subtext hover:bg-white/[0.08] transition"
                    >
                      <Settings className="w-4 h-4 glass-muted" />
                      <span>Hostel Settings</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t glass-divider">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/15 transition text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
