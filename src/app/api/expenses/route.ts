import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const where: any = {};
    if (category && category !== 'ALL') {
      where.category = category;
    }

    const [expenses, allExpenses] = await Promise.all([
      prisma.expense.findMany({
        where,
        orderBy: { date: 'desc' },
      }),
      prisma.expense.findMany({
        select: { category: true, amount: true },
      }),
    ]);

    const filteredTotal = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalAllAmount = allExpenses.reduce((acc, curr) => acc + curr.amount, 0);

    const categorySummary: { [key: string]: number } = {};
    allExpenses.forEach((e) => {
      categorySummary[e.category] = (categorySummary[e.category] || 0) + e.amount;
    });

    const formatted = expenses.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      amount: e.amount,
      date: e.date.toISOString(),
      description: e.description,
      recordedBy: e.recordedBy,
    }));

    return NextResponse.json({
      success: true,
      totalAmount: filteredTotal,
      totalAllAmount,
      totalAllCount: allExpenses.length,
      categorySummary,
      expenses: formatted,
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { title, category, amount, date, description, recordedBy } = body;

    const parsedAmount = parseFloat(amount);
    if (!title || isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Valid title and amount are required' }, { status: 400 });
    }

    const parsedDate = date ? new Date(date) : new Date();
    const validDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

    const expense = await prisma.expense.create({
      data: {
        title: title.trim(),
        category: category || 'OTHER',
        amount: parsedAmount,
        date: validDate,
        description: description || null,
        recordedBy: recordedBy?.trim() || user.name || 'Admin',
      },
    });

    return NextResponse.json({ success: true, expense });
  } catch (error) {
    console.error('Error recording expense:', error);
    return NextResponse.json({ error: 'Failed to record expense' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Expense ID is required' }, { status: 400 });
    }

    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Expense deleted' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 });
  }
}
