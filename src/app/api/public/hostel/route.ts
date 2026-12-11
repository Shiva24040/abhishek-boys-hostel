import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  DEFAULT_SHARING_OPTIONS,
  DEFAULT_WEEKLY_MENU,
  HOSTEL_INFO,
  SharingOption,
} from '@/lib/hostelConfig';

export const dynamic = 'force-dynamic';

const DAYS_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export async function GET() {
  try {
    const [rooms, menus, setting] = await Promise.all([
      prisma.room.findMany({
        include: { beds: true },
        orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      }),
      prisma.mealMenu.findMany(),
      prisma.hostelSetting.findFirst(),
    ]);

    const tierMap: Record<'1-sharing' | '2-sharing' | '3-sharing', { totalBeds: number; occupiedBeds: number }> = {
      '1-sharing': { totalBeds: 0, occupiedBeds: 0 },
      '2-sharing': { totalBeds: 0, occupiedBeds: 0 },
      '3-sharing': { totalBeds: 0, occupiedBeds: 0 },
    };

    rooms.forEach((room) => {
      const typeLower = (room.roomType || '').toLowerCase();
      let tier: '1-sharing' | '2-sharing' | '3-sharing' = '3-sharing';
      if (typeLower.includes('1-sharing') || typeLower.includes('single') || room.totalBeds === 1) {
        tier = '1-sharing';
      } else if (typeLower.includes('2-sharing') || typeLower.includes('double') || room.totalBeds === 2) {
        tier = '2-sharing';
      } else {
        tier = '3-sharing';
      }

      const total = room.beds.length || room.totalBeds;
      const occupied = room.beds.filter((b) => b.isOccupied).length;
      tierMap[tier].totalBeds += total;
      tierMap[tier].occupiedBeds += occupied;
    });

    const sharingOptions: SharingOption[] = DEFAULT_SHARING_OPTIONS.map((opt) => {
      const agg = tierMap[opt.id];
      if (agg.totalBeds === 0) {
        return opt;
      }
      const availableBeds = Math.max(0, agg.totalBeds - agg.occupiedBeds);
      return {
        ...opt,
        totalBeds: agg.totalBeds,
        availableBeds,
        status: availableBeds > 0 ? 'AVAILABLE' : 'FULL',
      };
    });

    const sortedMenus =
      menus.length > 0
        ? [...menus].sort((a, b) => DAYS_ORDER.indexOf(a.dayOfWeek) - DAYS_ORDER.indexOf(b.dayOfWeek))
        : DEFAULT_WEEKLY_MENU;

    const totalBeds = rooms.reduce((sum, r) => sum + (r.beds.length || r.totalBeds), 0);
    const occupiedBeds = rooms.reduce((sum, r) => sum + r.beds.filter((b) => b.isOccupied).length, 0);
    const availableBeds = Math.max(0, totalBeds - occupiedBeds);

    const dbAddr = setting?.address || '';
    const isOldPlaceholderAddr = /greater noida|knowledge park/i.test(dbAddr);

    return NextResponse.json({
      success: true,
      hostelInfo: {
        name: setting?.hostelName || HOSTEL_INFO.name,
        tagline:
          setting?.tagline && !/smart hostel management/i.test(setting.tagline)
            ? setting.tagline
            : HOSTEL_INFO.tagline,
        address: dbAddr && !isOldPlaceholderAddr ? dbAddr : HOSTEL_INFO.address,
        phone:
          setting?.phone === '+91 76589 18627' ? setting.phone : HOSTEL_INFO.phone,
        email:
          setting?.email === 'maheshholkunde@gmail.com' ? setting.email : HOSTEL_INFO.email,
        upiId: HOSTEL_INFO.upiId,
      },
      sharingOptions,
      weeklyMenu: sortedMenus,
      stats: {
        totalRooms: rooms.length || 10,
        totalBeds: totalBeds || 28,
        occupiedBeds,
        availableBeds: totalBeds ? availableBeds : 9,
      },
    });
  } catch (error) {
    console.warn('Public hostel API falling back to defaults:', error);
    return NextResponse.json({
      success: true,
      fallback: true,
      hostelInfo: HOSTEL_INFO,
      sharingOptions: DEFAULT_SHARING_OPTIONS,
      weeklyMenu: DEFAULT_WEEKLY_MENU,
      stats: {
        totalRooms: 10,
        totalBeds: 28,
        occupiedBeds: 19,
        availableBeds: 9,
      },
    });
  }
}
