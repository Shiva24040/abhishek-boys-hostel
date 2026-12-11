import type { Metadata } from 'next';
import './globals.css';
import AppShell from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: 'Abhishek Boys Hostel | Your Home Away From Home',
  description:
    'Abhishek Boys Hostel in Meerpet X Road, Hyderabad — 5 mins from TRR College of Technology. Rooms, Homely Telugu Mess, UPI Fee Pay & Resident Portal.',
  icons: {
    icon: '/images/hostel-logo.jpg',
    apple: '/images/hostel-logo.jpg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-glass="midnight" suppressHydrationWarning>
      <body className="antialiased min-h-screen">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
