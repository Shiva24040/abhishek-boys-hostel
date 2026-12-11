import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { DEFAULT_WEEKLY_MENU } from '@/lib/hostelConfig';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const menus = await prisma.mealMenu.findMany();

    menus.sort((a, b) => daysOrder.indexOf(a.dayOfWeek) - daysOrder.indexOf(b.dayOfWeek));

    const jsDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayIndex = new Date().getDay();
    const todayDayName = jsDays[todayIndex];
    const tomorrowDayName = jsDays[(todayIndex + 1) % 7];

    const todayMenu = menus.find((m) => m.dayOfWeek === todayDayName);
    const tomorrowMenu = menus.find((m) => m.dayOfWeek === tomorrowDayName);

    return NextResponse.json({
      success: true,
      todayDayName,
      tomorrowDayName,
      todayMenu,
      tomorrowMenu,
      weeklyMenu: menus,
    });
  } catch (error) {
    console.warn('Error fetching mess menu, returning default Telugu menu:', error);
    const jsDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayIndex = new Date().getDay();
    const todayDayName = jsDays[todayIndex];
    const tomorrowDayName = jsDays[(todayIndex + 1) % 7];
    const todayMenu = DEFAULT_WEEKLY_MENU.find((m) => m.dayOfWeek === todayDayName);
    const tomorrowMenu = DEFAULT_WEEKLY_MENU.find((m) => m.dayOfWeek === tomorrowDayName);

    return NextResponse.json({
      success: true,
      todayDayName,
      tomorrowDayName,
      todayMenu,
      tomorrowMenu,
      weeklyMenu: DEFAULT_WEEKLY_MENU,
    });
  }
}

export async function PUT(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, breakfast, lunch, snacks, dinner, isSpecialDay, notes } = body;

    if (!id) {
      return NextResponse.json({ error: 'Menu ID is required' }, { status: 400 });
    }

    const updated = await prisma.mealMenu.update({
      where: { id },
      data: {
        breakfast: breakfast || undefined,
        lunch: lunch || undefined,
        snacks: snacks || undefined,
        dinner: dinner || undefined,
        isSpecialDay: isSpecialDay !== undefined ? isSpecialDay : undefined,
        notes: notes !== undefined ? notes : undefined,
      },
    });

    return NextResponse.json({ success: true, menu: updated });
  } catch (error) {
    console.error('Error updating meal menu:', error);
    return NextResponse.json({ error: 'Failed to update menu' }, { status: 500 });
  }
}
