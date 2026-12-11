import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_SECRET = process.env.AUTH_SECRET || 'abhishek-hostel-secure-jwt-secret-key-2026-production';
const encodedSecret = new TextEncoder().encode(AUTH_SECRET);

async function verifySessionToken(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signatureB64] = parts;

    const key = await crypto.subtle.importKey(
      'raw',
      encodedSecret,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const base64 = signatureB64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const paddedBase64 = pad ? base64 + '='.repeat(4 - pad) : base64;
    const binarySig = Uint8Array.from(atob(paddedBase64), (c) => c.charCodeAt(0));

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const isValid = await crypto.subtle.verify('HMAC', key, binarySig, data);
    if (!isValid) return null;

    const pBase64 = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    const pPadded = pBase64.length % 4 ? pBase64 + '='.repeat(4 - (pBase64.length % 4)) : pBase64;
    const payload = JSON.parse(atob(pPadded));

    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null;
    }

    return payload as { id: string; role: string; email: string; name: string };
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Public landing page is always accessible without login
  if (pathname === '/') {
    return NextResponse.next();
  }

  const token = request.cookies.get('abh_token')?.value;
  const session = token ? await verifySessionToken(token) : null;

  const authRoutes = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-phone'];
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  const adminOnlyRoutes = [
    '/admin',
    '/admin-dashboard',
    '/rooms',
    '/students',
    '/fees',
    '/receipts',
    '/expenses',
    '/visitors',
    '/reports',
    '/settings',
    '/notices',
    '/complaints',
    '/announcements',
    '/mess',
    '/rules',
  ];
  const isAdminRoute = adminOnlyRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + '/')
  );
  const isStudentRoute =
    pathname === '/student' ||
    pathname.startsWith('/student/') ||
    pathname === '/student-dashboard' ||
    pathname.startsWith('/student-dashboard/');

  // If already logged in, redirect away from login/signup
  if (isAuthRoute && session) {
    const target =
      session.role === 'ADMIN' || session.role === 'WARDEN'
        ? '/admin-dashboard'
        : '/student-dashboard';
    return NextResponse.redirect(new URL(target, request.url));
  }

  // Protect Admin Routes
  if (isAdminRoute) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('portal', 'admin');
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== 'ADMIN' && session.role !== 'WARDEN') {
      return NextResponse.redirect(new URL('/student-dashboard', request.url));
    }
  }

  // Protect Student Routes
  if (isStudentRoute) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('portal', 'student');
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role === 'ADMIN' || session.role === 'WARDEN') {
      return NextResponse.redirect(new URL('/admin-dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
