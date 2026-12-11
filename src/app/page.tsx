'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  MessageCircle,
  LogIn,
  BedDouble,
  CheckCircle2,
  Wifi,
  Zap,
  ShieldCheck,
  Droplets,
  Flame,
  WashingMachine,
  Sparkles,
  UtensilsCrossed,
  Coffee,
  Sun,
  Sunset,
  Moon,
  Navigation,
  Clock,
  GraduationCap,
  Send,
  Star,
  ArrowRight,
  Lock,
  X,
} from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import {
  DEFAULT_SHARING_OPTIONS,
  DEFAULT_WEEKLY_MENU,
  HOSTEL_AMENITIES,
  HOSTEL_INFO,
  SharingOption,
  WeeklyMenuDay,
  buildWhatsAppUrl,
} from '@/lib/hostelConfig';
import {
  getStoredSharingOptions,
  getStoredWeeklyMenu,
  saveStoredSharingOptions,
} from '@/lib/hostelStore';

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function getTodayDayName(): string {
  const jsDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return jsDays[new Date().getDay()] || 'Monday';
}

const AMENITY_ICONS: Record<string, React.ReactNode> = {
  wifi: <Wifi className="w-5 h-5" />,
  power: <Zap className="w-5 h-5" />,
  cctv: <ShieldCheck className="w-5 h-5" />,
  'ro-water': <Droplets className="w-5 h-5" />,
  geyser: <Flame className="w-5 h-5" />,
  laundry: <WashingMachine className="w-5 h-5" />,
  housekeeping: <Sparkles className="w-5 h-5" />,
  food: <UtensilsCrossed className="w-5 h-5" />,
};

const AMENITY_TINTS: Record<string, string> = {
  wifi: 'glass-tint-blue',
  power: 'glass-tint-amber',
  cctv: 'glass-tint-emerald',
  'ro-water': 'glass-tint-indigo',
  geyser: 'glass-tint-orange',
  laundry: 'glass-tint-purple',
  housekeeping: 'glass-tint-blue',
  food: 'glass-tint-emerald',
};

export default function PublicLandingPage() {
  const [sideNavOpen, setSideNavOpen] = useState(false);
  const [sharingOptions, setSharingOptions] = useState<SharingOption[]>(DEFAULT_SHARING_OPTIONS);
  const [weeklyMenu, setWeeklyMenu] = useState<WeeklyMenuDay[]>(DEFAULT_WEEKLY_MENU);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [totalAvailableBeds, setTotalAvailableBeds] = useState<number>(9);
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    college: 'TRR College of Technology',
    sharingType: '2-Sharing',
    moveInDate: '',
  });
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  useEffect(() => {
    setSelectedDay(getTodayDayName());

    const loadPublicData = async () => {
      // Immediately hydrate from localStorage if admin made local edits
      const storedSharing = getStoredSharingOptions();
      const storedMenu = getStoredWeeklyMenu();
      setSharingOptions(storedSharing);
      setWeeklyMenu(storedMenu);
      setTotalAvailableBeds(storedSharing.reduce((sum, s) => sum + s.availableBeds, 0));

      try {
        const res = await fetch('/api/public/hostel', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.success) {
          if (Array.isArray(data.sharingOptions) && data.sharingOptions.length > 0 && !data.fallback) {
            setSharingOptions(data.sharingOptions);
            saveStoredSharingOptions(data.sharingOptions);
            const avail = data.sharingOptions.reduce(
              (sum: number, s: SharingOption) => sum + s.availableBeds,
              0
            );
            setTotalAvailableBeds(avail);
          }
          if (Array.isArray(data.weeklyMenu) && data.weeklyMenu.length > 0 && !data.fallback) {
            setWeeklyMenu(data.weeklyMenu);
          }
        }
      } catch {
        // Silently keep localStorage / default data
      }
    };

    loadPublicData();

    const handleSync = () => {
      const updated = getStoredSharingOptions();
      setSharingOptions(updated);
      setTotalAvailableBeds(updated.reduce((sum, s) => sum + s.availableBeds, 0));
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('abh-store-updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('abh-store-updated', handleSync);
    };
  }, []);

  const activeDayMenu =
    weeklyMenu.find((m) => m.dayOfWeek === selectedDay) || weeklyMenu[0] || DEFAULT_WEEKLY_MENU[0];

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      `Hello *${HOSTEL_INFO.name}*!`,
      `I would like to enquire about hostel admission:`,
      `• *Name:* ${inquiryForm.name.trim() || 'Student'}`,
      `• *College:* ${inquiryForm.college.trim() || 'TRR College of Technology'}`,
      `• *Preferred Sharing:* ${inquiryForm.sharingType}`,
      `• *Expected Move-in Date:* ${inquiryForm.moveInDate || 'Immediate / This Month'}`,
      `Please share bed availability and visit timings.`,
    ];
    const url = buildWhatsAppUrl(lines.join('\n'));
    window.open(url, '_blank', 'noopener,noreferrer');
    setInquirySubmitted(true);
    setTimeout(() => setInquirySubmitted(false), 4000);
  };

  const heroWhatsAppUrl = buildWhatsAppUrl(
    `Hello ${HOSTEL_INFO.name}, I would like to book a hostel visit near Meerpet X Road / TRR College. Please share available rooms and timings.`
  );

  return (
    <div className="min-h-screen flex flex-col glass-text">
      {/* Slide-out Side Tabs Drawer (toggled by clicking logo) */}
      {sideNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setSideNavOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 glass-sidebar text-slate-200 flex flex-col transition-transform duration-300 ease-in-out ${
          sideNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => setSideNavOpen((prev) => !prev)}
            className="flex items-center space-x-3 text-left group cursor-pointer focus:outline-none"
            title="Click logo to close side tabs"
          >
            <div className="w-10 h-10 rounded-2xl bg-white p-0.5 flex items-center justify-center shadow-lg border border-white/40 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
              <img
                src={HOSTEL_INFO.logoUrl}
                alt={HOSTEL_INFO.name}
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white truncate">{HOSTEL_INFO.name}</p>
              <p className="text-[10px] text-cyan-300 font-semibold truncate">{HOSTEL_INFO.tagline}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSideNavOpen(false)}
            className="p-1.5 text-slate-300 hover:text-white rounded-xl bg-white/10 transition"
            title="Close side tabs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Quick Sections
          </div>
          {[
            { href: '#rooms', label: 'Rooms & Beds', icon: BedDouble },
            { href: '#menu', label: 'Weekly Food Menu', icon: UtensilsCrossed },
            { href: '#amenities', label: 'Amenities & Security', icon: ShieldCheck },
            { href: '#location', label: 'Location & Enquiry', icon: MapPin },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setSideNavOpen(false)}
                className="flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-slate-300/90 hover:text-white hover:bg-white/[0.08] transition"
              >
                <Icon className="w-4 h-4 text-cyan-300" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <a
            href={heroWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setSideNavOpen(false)}
            className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl glass-btn-emerald text-xs font-bold"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Book on WhatsApp</span>
          </a>
          <Link
            href="/login"
            onClick={() => setSideNavOpen(false)}
            className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl glass-btn-primary text-xs font-bold"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Student / Admin Login</span>
          </Link>
        </div>
      </aside>

      {/* Public Top Navigation */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSideNavOpen((prev) => !prev)}
            className="flex items-center space-x-3 min-w-0 text-left group cursor-pointer rounded-2xl p-1 pr-2.5 hover:bg-white/[0.06] transition focus:outline-none"
            title="Click logo to open / close side tabs"
            aria-label="Toggle side navigation"
          >
            <div className="w-11 h-11 rounded-2xl bg-white p-0.5 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.45)] border border-white/40 shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
              <img
                src={HOSTEL_INFO.logoUrl}
                alt={HOSTEL_INFO.name}
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black tracking-tight glass-text truncate group-hover:text-cyan-300 transition-colors">
                {HOSTEL_INFO.name}
              </div>
              <div className="text-[11px] font-semibold text-cyan-400 truncate">
                {HOSTEL_INFO.tagline}
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center space-x-1 text-xs font-bold">
            <a href="#rooms" className="px-3 py-2 rounded-xl glass-subtext hover:glass-text hover:bg-white/[0.06] transition">
              Rooms & Beds
            </a>
            <a href="#menu" className="px-3 py-2 rounded-xl glass-subtext hover:glass-text hover:bg-white/[0.06] transition">
              Food Menu
            </a>
            <a href="#amenities" className="px-3 py-2 rounded-xl glass-subtext hover:glass-text hover:bg-white/[0.06] transition">
              Amenities
            </a>
            <a href="#location" className="px-3 py-2 rounded-xl glass-subtext hover:glass-text hover:bg-white/[0.06] transition">
              Location & Enquiry
            </a>
          </nav>

          <div className="flex items-center space-x-2 shrink-0">
            <a
              href={`tel:${HOSTEL_INFO.telPhone}`}
              className="hidden lg:inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl glass-pill text-xs font-bold glass-text hover:border-cyan-400/50 transition"
            >
              <Phone className="w-3.5 h-3.5 text-cyan-400" />
              <span>{HOSTEL_INFO.phone}</span>
            </a>
            <ThemeToggle compact />
            <a
              href={heroWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl glass-btn-emerald text-xs font-bold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <Link
              href="/login"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl glass-btn-primary text-xs font-bold"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Student / Admin Login</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12 sm:space-y-16">
        {/* 1. HERO SECTION */}
        <section className="glass-hero rounded-3xl p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          <img
            src={HOSTEL_INFO.buildingImageUrl}
            alt="Abhishek Boys Hostel Building"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-[center_35%] opacity-20 mix-blend-luminosity"
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-cyan-200 text-xs font-bold backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{HOSTEL_INFO.tagline}</span>
                </span>
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{totalAvailableBeds} Beds Available Now</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.1]">
                {HOSTEL_INFO.name}
                <span className="block text-xl sm:text-2xl font-bold text-cyan-200 mt-2">
                  Meerpet Chowrasta / X Road, Hyderabad
                </span>
              </h1>

              <p className="text-sm sm:text-base text-blue-100/90 max-w-2xl leading-relaxed">
                Clean, safe, and student-friendly boys accommodation located{' '}
                <strong className="text-white">Opposite Iyengar Bakery, Meerpet X Road</strong> —
                just <strong className="text-cyan-200">5 mins from TRR College of Technology</strong>{' '}
                and close to Badangpet. Enjoy homely Telugu meals, high-speed Wi-Fi, 24/7 power
                backup, and CCTV security.
              </p>

              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-white inline-flex items-center space-x-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-cyan-300" />
                  <span>5 mins from TRR College of Technology</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-white inline-flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-300" />
                  <span>Opposite Iyengar Bakery • Close to Badangpet</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={heroWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn-emerald inline-flex items-center space-x-2 px-6 py-3.5 rounded-2xl text-sm font-extrabold shadow-xl"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Book a Visit on WhatsApp</span>
                </a>
                <Link
                  href="/login"
                  className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-bold transition backdrop-blur-md"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Student / Admin Login</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                  Sharing Options
                </p>
                <p className="text-2xl font-black text-white">1 / 2 / 3</p>
                <p className="text-xs text-blue-100/80">Cot, Mattress & Locker included</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Monthly Starting
                </p>
                <p className="text-2xl font-black text-white">₹5,500</p>
                <p className="text-xs text-blue-100/80">Includes 3-Time Telugu Mess</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  Helpline & Booking
                </p>
                <p className="text-base sm:text-lg font-black text-white font-mono">
                  {HOSTEL_INFO.phone}
                </p>
                <p className="text-xs text-blue-100/80">Direct Warden Support</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                  Security & Power
                </p>
                <p className="text-2xl font-black text-white">24 / 7</p>
                <p className="text-xs text-blue-100/80">CCTV + Inverter Backup</p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ROOMS & BEDS AVAILABILITY SECTION */}
        <section id="rooms" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="glass-tint-blue px-3 py-1 rounded-full text-xs font-bold inline-flex items-center space-x-1.5 mb-2">
                <BedDouble className="w-3.5 h-3.5" />
                <span>Live Room & Bed Availability</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black glass-text">
                Choose Your Room Sharing Plan
              </h2>
              <p className="text-xs sm:text-sm glass-muted mt-1">
                Every room includes cot, mattress, personal cupboard/locker, study table, and attached/clean washroom.
              </p>
            </div>
            <Link
              href="/login?portal=admin"
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 inline-flex items-center space-x-1 shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Bed Manager →</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {sharingOptions.map((room) => {
              const isAvailable = room.availableBeds > 0 && room.status !== 'FULL';
              const waMsg = `Hello ${HOSTEL_INFO.name}, I am interested in the *${room.title}* room (₹${room.monthlyRent.toLocaleString('en-IN')}/month). Please confirm bed availability and visit timing.`;

              return (
                <div
                  key={room.id}
                  className="glass-card-hover rounded-3xl p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="glass-tint-indigo px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          {room.badge}
                        </span>
                        <h3 className="text-xl font-black glass-text mt-2">{room.title}</h3>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black ${
                          isAvailable ? 'glass-tint-emerald' : 'glass-tint-rose'
                        }`}
                      >
                        {isAvailable ? `${room.availableBeds} Bed${room.availableBeds === 1 ? '' : 's'} Left` : 'Full'}
                      </span>
                    </div>

                    <div className="glass-inset rounded-2xl p-4 flex items-baseline justify-between">
                      <div>
                        <span className="text-2xl font-black text-emerald-400">
                          ₹{room.monthlyRent.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs glass-muted"> / month</span>
                      </div>
                      <span className="text-[11px] font-semibold glass-subtext">
                        {room.availableBeds} / {room.totalBeds} beds open
                      </span>
                    </div>

                    <p className="text-xs glass-subtext leading-relaxed">{room.description}</p>

                    <div className="space-y-2 pt-1">
                      {room.facilities.map((fac) => (
                        <div key={fac} className="flex items-start space-x-2 text-xs glass-text">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{fac}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <a
                    href={buildWhatsAppUrl(waMsg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center space-x-2 transition ${
                      isAvailable ? 'glass-btn-emerald' : 'glass-pill hover:border-blue-400/50'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {isAvailable ? `Book / Enquire (${room.title})` : `Join Waitlist on WhatsApp`}
                    </span>
                  </a>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. WEEKLY FOOD MENU SECTION */}
        <section id="menu" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="glass-tint-orange px-3 py-1 rounded-full text-xs font-bold inline-flex items-center space-x-1.5 mb-2">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>Homely Telugu Food</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black glass-text">Weekly Mess Menu</h2>
              <p className="text-xs sm:text-sm glass-muted mt-1">
                Hygienic, home-style Andhra & Telangana meals served fresh 4 times a day.
              </p>
            </div>
            {activeDayMenu?.isSpecialDay && (
              <span className="glass-tint-amber px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center space-x-1.5 self-start sm:self-auto">
                <Star className="w-3.5 h-3.5" />
                <span>Sunday Special Biryani Feast</span>
              </span>
            )}
          </div>

          <div className="glass-card rounded-3xl p-4 sm:p-6 space-y-5">
            {/* Day Switcher Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {DAYS_OF_WEEK.map((day) => {
                const isActive = selectedDay === day;
                const isToday = day === getTodayDayName();
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                      isActive ? 'glass-pill-active' : 'glass-pill'
                    }`}
                  >
                    <span>{day}</span>
                    {isToday && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-white/20">
                        TODAY
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4 Meal Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-inset rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-amber-400">
                    <Coffee className="w-4 h-4" />
                    <span>Breakfast</span>
                  </span>
                  <span className="text-[10px] glass-muted font-semibold">7:30 – 9:30 AM</span>
                </div>
                <p className="text-xs sm:text-sm glass-text font-medium leading-relaxed">
                  {activeDayMenu.breakfast}
                </p>
              </div>

              <div className="glass-inset rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-yellow-400">
                    <Sun className="w-4 h-4" />
                    <span>Lunch</span>
                  </span>
                  <span className="text-[10px] glass-muted font-semibold">12:30 – 2:30 PM</span>
                </div>
                <p className="text-xs sm:text-sm glass-text font-medium leading-relaxed">
                  {activeDayMenu.lunch}
                </p>
              </div>

              <div className="glass-inset rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-orange-400">
                    <Sunset className="w-4 h-4" />
                    <span>Evening Snacks</span>
                  </span>
                  <span className="text-[10px] glass-muted font-semibold">5:00 – 6:00 PM</span>
                </div>
                <p className="text-xs sm:text-sm glass-text font-medium leading-relaxed">
                  {activeDayMenu.snacks}
                </p>
              </div>

              <div className="glass-inset rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-indigo-400">
                    <Moon className="w-4 h-4" />
                    <span>Dinner</span>
                  </span>
                  <span className="text-[10px] glass-muted font-semibold">7:45 – 9:45 PM</span>
                </div>
                <p className="text-xs sm:text-sm glass-text font-medium leading-relaxed">
                  {activeDayMenu.dinner}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. AMENITIES & 24/7 SECURITY GRID */}
        <section id="amenities" className="space-y-6 scroll-mt-24">
          <div>
            <span className="glass-tint-emerald px-3 py-1 rounded-full text-xs font-bold inline-flex items-center space-x-1.5 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Amenities & 24/7 Security</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black glass-text">
              Everything Students Need Under One Roof
            </h2>
            <p className="text-xs sm:text-sm glass-muted mt-1">
              Designed for comfort, study focus, hygiene, and complete parent peace of mind.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOSTEL_AMENITIES.map((item) => (
              <div key={item.key} className="glass-card-hover rounded-3xl p-5 space-y-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${AMENITY_TINTS[item.key] || 'glass-tint-blue'}`}>
                  {AMENITY_ICONS[item.key]}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold glass-text">{item.title}</h3>
                  <p className="text-xs glass-subtext mt-1 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. LOCATION & CONTACT SECTION */}
        <section id="location" className="space-y-6 scroll-mt-24">
          <div>
            <span className="glass-tint-indigo px-3 py-1 rounded-full text-xs font-bold inline-flex items-center space-x-1.5 mb-2">
              <MapPin className="w-3.5 h-3.5" />
              <span>Location & Quick Enquiry</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black glass-text">
              Visit Us at Meerpet Chowrasta, Hyderabad
            </h2>
            <p className="text-xs sm:text-sm glass-muted mt-1">{HOSTEL_INFO.address}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Map + Commute Badges */}
            <div className="lg:col-span-7 glass-card rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                <span className="glass-tint-blue px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>5 mins to TRR College of Technology</span>
                </span>
                <span className="glass-tint-emerald px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Close to Badangpet & LB Nagar</span>
                </span>
                <span className="glass-tint-amber px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Opposite Iyengar Bakery</span>
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border glass-divider h-72 sm:h-80 bg-slate-900/50">
                <iframe
                  title="Abhishek Boys Hostel - Meerpet Chowrasta, Hyderabad"
                  src={HOSTEL_INFO.mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-xs glass-subtext space-y-1">
                  <p className="font-bold glass-text">{HOSTEL_INFO.shortAddress}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <a
                      href={`tel:${HOSTEL_INFO.telPhone}`}
                      className="inline-flex items-center space-x-1.5 hover:text-cyan-400 transition"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-mono font-bold">{HOSTEL_INFO.phone}</span>
                    </a>
                    <a
                      href={`mailto:${HOSTEL_INFO.email}`}
                      className="inline-flex items-center space-x-1.5 hover:text-cyan-400 transition font-semibold"
                    >
                      <span>{HOSTEL_INFO.email}</span>
                    </a>
                  </div>
                </div>
                <a
                  href={HOSTEL_INFO.mapDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-pill px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 self-start sm:self-auto"
                >
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Open in Google Maps</span>
                </a>
              </div>
            </div>

            {/* Quick WhatsApp Inquiry Form */}
            <div className="lg:col-span-5 glass-card rounded-3xl p-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-black glass-text">Quick WhatsApp Enquiry</h3>
                  <p className="text-xs glass-muted mt-0.5">
                    Fill your details below to send an instant room inquiry directly to our warden on WhatsApp.
                  </p>
                </div>

                {inquirySubmitted && (
                  <div className="p-3 rounded-2xl glass-tint-emerald text-xs font-semibold flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>WhatsApp opened with your formatted hostel inquiry!</span>
                  </div>
                )}

                <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold glass-subtext mb-1">
                      Student Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={inquiryForm.name}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold glass-subtext mb-1">
                      College / Coaching Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. TRR College of Technology"
                      value={inquiryForm.college}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, college: e.target.value })}
                      className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold glass-subtext mb-1">
                        Sharing Type
                      </label>
                      <select
                        value={inquiryForm.sharingType}
                        onChange={(e) =>
                          setInquiryForm({ ...inquiryForm, sharingType: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
                      >
                        <option value="1-Sharing">1-Sharing (₹8,500/mo)</option>
                        <option value="2-Sharing">2-Sharing (₹6,500/mo)</option>
                        <option value="3-Sharing">3-Sharing (₹5,500/mo)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold glass-subtext mb-1">
                        Move-in Date
                      </label>
                      <input
                        type="date"
                        value={inquiryForm.moveInDate}
                        onChange={(e) =>
                          setInquiryForm({ ...inquiryForm, moveInDate: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 glass-input rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 glass-btn-emerald rounded-2xl text-xs font-extrabold flex items-center justify-center space-x-2 mt-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Enquiry via WhatsApp</span>
                  </button>
                </form>
              </div>

              <div className="mt-5 pt-4 border-t glass-divider flex items-center justify-between text-xs glass-muted">
                <span>Direct Call / WhatsApp:</span>
                <a
                  href={`tel:${HOSTEL_INFO.telPhone}`}
                  className="font-mono font-bold text-cyan-400 hover:underline"
                >
                  {HOSTEL_INFO.phone}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t glass-divider py-6 px-4 sm:px-6 text-xs glass-muted">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <span className="font-bold glass-text">{HOSTEL_INFO.name}</span> •{' '}
            {HOSTEL_INFO.tagline} • {HOSTEL_INFO.shortAddress}
            <div className="mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
              <a href={`tel:${HOSTEL_INFO.telPhone}`} className="hover:text-cyan-400 font-mono">
                {HOSTEL_INFO.phone}
              </a>
              <span>•</span>
              <a href={`mailto:${HOSTEL_INFO.email}`} className="hover:text-cyan-400">
                {HOSTEL_INFO.email}
              </a>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/login?portal=student" className="hover:text-cyan-400 font-semibold">
              Student Login
            </Link>
            <Link href="/login?portal=admin" className="hover:text-cyan-400 font-semibold">
              Admin Login
            </Link>
            <a
              href={heroWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:underline font-semibold"
            >
              WhatsApp {HOSTEL_INFO.phone}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
