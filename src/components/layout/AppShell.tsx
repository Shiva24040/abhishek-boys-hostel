'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BedDouble, Users, CreditCard, Menu } from 'lucide-react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import GlassBackground from './GlassBackground';
import { UserRole } from '@/lib/types';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const pathname = usePathname();

  const authRoutes = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-phone'];
  const isAuthPage = authRoutes.some((route) => pathname.startsWith(route));
  const isPublicLanding = pathname === '/';
  const isStudentPortal =
    pathname === '/student' ||
    pathname.startsWith('/student/') ||
    pathname === '/student-dashboard' ||
    pathname.startsWith('/student-dashboard/');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('abh_glass_theme');
      if (saved === 'crystal' || saved === 'midnight') {
        document.documentElement.setAttribute('data-glass', saved);
      } else {
        document.documentElement.setAttribute('data-glass', 'midnight');
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (isAuthPage || isPublicLanding) return;
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d?.user) {
          setUserRole(d.user.role);
        }
      })
      .catch(() => {});
  }, [pathname, isAuthPage, isPublicLanding]);

  // Public landing page, Auth pages, and Student Portal get clean glass backdrop without admin sidebar/navbar
  if (isPublicLanding || isAuthPage || isStudentPortal) {
    return (
      <div className="min-h-screen relative isolate">
        <GlassBackground />
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen relative isolate flex flex-col glass-text">
      <GlassBackground />

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        userRole={userRole}
      />

      <div className={`flex flex-col flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'}`}>
        <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-12">
          {children}
        </main>

        {/* Mobile Glassius Bottom Navigation */}
        <div className="lg:hidden fixed bottom-3 left-3 right-3 z-40 glass-nav rounded-2xl border glass-divider px-3 py-2 flex items-center justify-around shadow-2xl no-print">
          <Link
            href="/admin-dashboard"
            className={`flex flex-col items-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition ${
              pathname === '/admin' || pathname === '/admin-dashboard'
                ? 'text-blue-400 bg-blue-500/15'
                : 'glass-muted'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/rooms"
            className={`flex flex-col items-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition ${
              pathname === '/rooms' ? 'text-blue-400 bg-blue-500/15' : 'glass-muted'
            }`}
          >
            <BedDouble className="w-5 h-5 mb-0.5" />
            <span>Rooms</span>
          </Link>
          <Link
            href="/students"
            className={`flex flex-col items-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition ${
              pathname.startsWith('/students') ? 'text-blue-400 bg-blue-500/15' : 'glass-muted'
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span>Residents</span>
          </Link>
          <Link
            href="/fees"
            className={`flex flex-col items-center py-1 px-2.5 rounded-xl text-[10px] font-bold transition ${
              pathname === '/fees' ? 'text-blue-400 bg-blue-500/15' : 'glass-muted'
            }`}
          >
            <CreditCard className="w-5 h-5 mb-0.5" />
            <span>Fees</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center py-1 px-2.5 rounded-xl text-[10px] font-bold glass-muted hover:text-blue-400 transition"
          >
            <Menu className="w-5 h-5 mb-0.5" />
            <span>More</span>
          </button>
        </div>
      </div>
    </div>
  );
}
