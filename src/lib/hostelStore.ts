'use client';

import {
  DEFAULT_SHARING_OPTIONS,
  DEFAULT_WEEKLY_MENU,
  SharingOption,
  WeeklyMenuDay,
} from './hostelConfig';

export interface ClientSession {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'WARDEN' | 'STUDENT';
  picture?: string;
  avatar?: string;
  sub?: string;
  studentId?: string;
  username?: string;
  phone?: string;
  isDemoMode?: boolean;
}

const SESSION_KEY = 'abh_session';
const SHARING_KEY = 'abh_sharing_availability';
const MENU_KEY = 'abh_weekly_menu';
const DEMO_NOTICES_KEY = 'abh_demo_notices';
const DEMO_COMPLAINTS_KEY = 'abh_demo_complaints';
const DEMO_RECEIPTS_KEY = 'abh_demo_receipts';

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function notifyHostelStoreChanged() {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent('abh-store-updated'));
}

export function saveClientSession(session: ClientSession | null) {
  if (!isBrowser()) return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    notifyHostelStoreChanged();
  } catch {}
}

export function getClientSession(): ClientSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ClientSession;
  } catch {
    return null;
  }
}

export function clearClientSession() {
  saveClientSession(null);
}

export function getStoredSharingOptions(): SharingOption[] {
  if (!isBrowser()) return DEFAULT_SHARING_OPTIONS;
  try {
    const raw = window.localStorage.getItem(SHARING_KEY);
    if (!raw) return DEFAULT_SHARING_OPTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {}
  return DEFAULT_SHARING_OPTIONS;
}

export function saveStoredSharingOptions(options: SharingOption[]) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SHARING_KEY, JSON.stringify(options));
    notifyHostelStoreChanged();
  } catch {}
}

export function getStoredWeeklyMenu(): WeeklyMenuDay[] {
  if (!isBrowser()) return DEFAULT_WEEKLY_MENU;
  try {
    const raw = window.localStorage.getItem(MENU_KEY);
    if (!raw) return DEFAULT_WEEKLY_MENU;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {}
  return DEFAULT_WEEKLY_MENU;
}

export function saveStoredWeeklyMenu(menu: WeeklyMenuDay[]) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(MENU_KEY, JSON.stringify(menu));
    notifyHostelStoreChanged();
  } catch {}
}

export function getDemoList<T>(key: 'notices' | 'complaints' | 'receipts', fallback: T[]): T[] {
  if (!isBrowser()) return fallback;
  const map = {
    notices: DEMO_NOTICES_KEY,
    complaints: DEMO_COMPLAINTS_KEY,
    receipts: DEMO_RECEIPTS_KEY,
  };
  try {
    const raw = window.localStorage.getItem(map[key]);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveDemoList<T>(key: 'notices' | 'complaints' | 'receipts', list: T[]) {
  if (!isBrowser()) return;
  const map = {
    notices: DEMO_NOTICES_KEY,
    complaints: DEMO_COMPLAINTS_KEY,
    receipts: DEMO_RECEIPTS_KEY,
  };
  try {
    window.localStorage.setItem(map[key], JSON.stringify(list));
    notifyHostelStoreChanged();
  } catch {}
}
