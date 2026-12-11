'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  BedDouble,
  Users,
  CreditCard,
  ReceiptText,
  AlertCircle,
  UserCheck,
  Megaphone,
  UtensilsCrossed,
  Receipt,
  FileSpreadsheet,
  ScrollText,
  Settings,
  X,
  Phone,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { UserRole } from '@/lib/types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle?: () => void;
  userRole?: UserRole | null;
}

function SidebarContent({ isOpen, onClose, onToggle, userRole = 'ADMIN' }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');

  const navItems = [
    { label: 'Dashboard', href: '/admin-dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Rooms & Beds', href: '/rooms', icon: BedDouble, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Students / Residents', href: '/students', icon: Users, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Fees & Payments', href: '/fees', icon: CreditCard, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Receipts', href: '/receipts', icon: ReceiptText, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Hostel Notices', href: '/notices', icon: Megaphone, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Complaints', href: '/complaints', icon: AlertCircle, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Visitor Logs', href: '/visitors', icon: UserCheck, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Announcements', href: '/announcements', icon: Megaphone, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Mess / Food Menu', href: '/mess', icon: UtensilsCrossed, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Hostel Expenses', href: '/expenses', icon: Receipt, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Reports & Export', href: '/reports', icon: FileSpreadsheet, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Hostel Rules', href: '/rules', icon: ScrollText, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Fee Payment Settings', href: '/settings?tab=payment', icon: CreditCard, roles: ['ADMIN', 'WARDEN'] },
    { label: 'User Management', href: '/settings?tab=users', icon: Users, roles: ['ADMIN', 'WARDEN'] },
    { label: 'Settings', href: '/settings', icon: Settings, roles: ['ADMIN', 'WARDEN'] },
  ];

  const effectiveRole = userRole || 'ADMIN';
  const filteredNav = navItems.filter((item) => item.roles.includes(effectiveRole));

  const checkIsActive = (href: string) => {
    if (href.includes('?tab=')) {
      const [base, query] = href.split('?');
      const expectedTab = new URLSearchParams(query).get('tab');
      return pathname === base && currentTab === expectedTab;
    }
    if (href === '/settings') {
      return pathname === '/settings' && (!currentTab || currentTab === 'general');
    }
    if (href === '/admin' || href === '/admin-dashboard') {
      return pathname === '/admin' || pathname === '/admin-dashboard';
    }
    return pathname === href || pathname.startsWith(href + '/');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 glass-sidebar text-slate-200 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header — click logo to close/toggle side tabs */}
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => (onToggle ? onToggle() : onClose())}
            className="flex items-center space-x-3 text-left group cursor-pointer focus:outline-none"
            title="Click logo to close side tabs"
          >
            <div className="w-10 h-10 rounded-2xl bg-white p-0.5 flex items-center justify-center shadow-[0_0_24px_rgba(59,130,246,0.45)] border border-white/40 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src="/images/hostel-logo.jpg"
                alt="Abhishek Boys Hostel"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div>
              <div className="text-sm font-black text-white tracking-wider uppercase group-hover:text-cyan-200 transition-colors">
                Abhishek Hostel
              </div>
              <div className="text-[10px] text-cyan-300 font-semibold flex items-center space-x-1">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Glassius Portal</span>
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-xl bg-white/10 transition"
            title="Close side tabs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 px-3 py-4 overflow-y-auto space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Hostel Operations
          </div>
          {filteredNav.map((item) => {
            const Icon = item.icon;
            const isActive = checkIsActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    onClose();
                  }
                }}
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-500/85 to-indigo-500/85 text-white shadow-[0_8px_24px_-6px_rgba(59,130,246,0.6)] border border-white/25 font-bold backdrop-blur-md'
                    : 'text-slate-300/85 hover:text-white hover:bg-white/[0.08] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-cyan-200' : 'text-slate-400 group-hover:text-cyan-300'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Hostel Quick Info Card */}
        <div className="p-3.5 m-3 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/15 text-[11px] text-slate-300 space-y-1.5 shadow-inner">
          <div className="flex items-center space-x-2 text-white font-semibold">
            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">Meerpet X Road, Hyderabad</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-300">
            <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <a href="tel:+917658918627" className="hover:text-white transition">
              +91 76589 18627
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function Sidebar(props: SidebarProps) {
  return (
    <React.Suspense fallback={null}>
      <SidebarContent {...props} />
    </React.Suspense>
  );
}
