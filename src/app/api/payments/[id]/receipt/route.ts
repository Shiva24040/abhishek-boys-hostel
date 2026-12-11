import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAdminRole, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const payment = await prisma.payment.findUnique({
      where: { id: params.id },
      include: {
        student: {
          include: { room: true, bed: true },
        },
        receipt: true,
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment record not found' }, { status: 404 });
    }

    if (!isAdminRole(user.role) && payment.studentId !== user.studentId) {
      return NextResponse.json({ error: 'Forbidden: You may only access your own fee receipts.' }, { status: 403 });
    }

    if (payment.amountPaid <= 0 && payment.status !== 'PAID' && payment.status !== 'PARTIALLY_PAID') {
      return NextResponse.json(
        { error: 'Official receipt is only available after payment is recorded or verified.' },
        { status: 400 }
      );
    }

    const hostel = await prisma.hostelSetting.findFirst();
    const hostelName = hostel?.hostelName || 'Abhishek Boys Hostel';
    const hostelAddress = hostel?.address || 'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road, Hyderabad – 500097';
    const hostelPhone = hostel?.phone || '+91 76589 18627';
    const hostelEmail = hostel?.email || 'maheshholkunde@gmail.com';
    const receiptNo = `ABH-RCP-${payment.year}${String(payment.monthIndex).padStart(2, '0')}-${payment.id.slice(0, 6).toUpperCase()}`;

    const balance = Math.max(0, payment.amount - payment.amountPaid);
    const paidDateStr = payment.paymentDate
      ? new Date(payment.paymentDate).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '—';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Receipt ${escapeHtml(receiptNo)} - ${escapeHtml(hostelName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 32px 16px; }
    .card { max-width: 720px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 32px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 18px; margin-bottom: 24px; gap: 16px; }
    .brand h1 { margin: 0; font-size: 22px; font-weight: 800; color: #0f172a; }
    .brand p { margin: 4px 0 0; font-size: 12px; color: #475569; }
    .meta { text-align: right; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .meta p { margin: 6px 0 0; font-size: 12px; color: #334155; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 24px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; }
    .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
    .val { font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    th { background: #f8fafc; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; }
    .right { text-align: right; }
    .total { font-size: 16px; font-weight: 800; color: #047857; }
    .footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #cbd5e1; padding-top: 16px; font-size: 11px; color: #64748b; }
    .actions { max-width: 720px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn { padding: 8px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #0f172a; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="card">
    <div class="header">
      <div class="brand">
        <h1>${escapeHtml(hostelName)}</h1>
        <p>${escapeHtml(hostelAddress)}</p>
        <p>Phone: ${escapeHtml(hostelPhone)} • Email: ${escapeHtml(hostelEmail)}</p>
      </div>
      <div class="meta">
        <span class="badge">${escapeHtml(payment.status.replace(/_/g, ' '))}</span>
        <p><strong>Receipt No:</strong> ${escapeHtml(receiptNo)}</p>
        <p><strong>Issued:</strong> ${escapeHtml(paidDateStr)}</p>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="label">Resident Name & ID</div>
        <div class="val">${escapeHtml(payment.student.fullName)} (${escapeHtml(payment.student.studentId)})</div>
      </div>
      <div class="box">
        <div class="label">Accommodation</div>
        <div class="val">Room ${escapeHtml(payment.student.room?.roomNumber || '—')} • ${escapeHtml(payment.student.bed?.bedNumber || '—')}</div>
      </div>
      <div class="box">
        <div class="label">Billing Month</div>
        <div class="val">${escapeHtml(payment.month)}</div>
      </div>
      <div class="box">
        <div class="label">Payment Method & Ref</div>
        <div class="val">${escapeHtml(payment.paymentMethod || 'Manual Verification')} • ${escapeHtml(payment.transactionId || '—')}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="right">Billed (₹)</th>
          <th class="right">Paid (₹)</th>
          <th class="right">Balance (₹)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Hostel Accommodation Fee — ${escapeHtml(payment.month)}</td>
          <td class="right">₹${payment.amount.toLocaleString('en-IN')}</td>
          <td class="right total">₹${payment.amountPaid.toLocaleString('en-IN')}</td>
          <td class="right">₹${balance.toLocaleString('en-IN')}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <span>Remarks: ${escapeHtml(payment.remarks || 'Verified by hostel administration')}</span>
      <span>Computer-generated official fee receipt</span>
    </div>
  </div>
</body>
</html>`;

    const url = new URL(request.url);
    const asDownload = url.searchParams.get('download') === '1';

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        ...(asDownload
          ? { 'Content-Disposition': `attachment; filename="${receiptNo}.html"` }
          : {}),
      },
    });
  } catch (error) {
    console.error('Error generating official receipt:', error);
    return NextResponse.json({ error: 'Failed to generate receipt' }, { status: 500 });
  }
}
