'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  BedDouble,
  IndianRupee,
  Users,
  GraduationCap,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Building2,
  Calendar,
} from 'lucide-react';
import Badge from '@/components/common/Badge';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface ReportData {
  reportMonth: string;
  availableMonths: string[];
  hostelSettings: {
    hostelName: string;
    address: string;
    phone: string;
  };
  occupancy: {
    totalRooms: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    rate: number;
    roomDetails: Array<{
      roomNumber: string;
      floor: number;
      totalBeds: number;
      occupiedBeds: number;
      availableBeds: number;
      occupants: string;
    }>;
  };
  fees: {
    totalExpected: number;
    totalCollected: number;
    totalPending: number;
    overdueAmount: number;
    collectionRate: number;
    paymentRecords: Array<{
      studentName: string;
      studentId: string;
      room: string;
      bed: string;
      amount: number;
      amountPaid: number;
      status: string;
      paymentDate: string | null;
      method: string;
    }>;
    pendingFees?: Array<{
      studentName: string;
      studentId: string;
      phone: string;
      room: string;
      bed: string;
      month: string;
      amount: number;
      amountPaid: number;
      balance: number;
      dueDate: string;
      status: string;
    }>;
  };
  students: {
    total: number;
    active: number;
    notice: number;
    left: number;
    collegeBreakdown: Array<{ name: string; count: number }>;
    admissions?: Array<{
      studentId: string;
      fullName: string;
      phone: string;
      email: string;
      collegeName: string;
      course: string;
      room: string;
      bed: string;
      joiningDate: string;
      leavingDate: string | null;
      monthlyFee: number;
      securityDeposit: number;
      status: string;
    }>;
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export default function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'occupancy' | 'fees' | 'pending' | 'admissions'>('overview');

  useEffect(() => {
    fetchReport(selectedMonth);
  }, [selectedMonth]);

  const fetchReport = async (month: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const url = month ? `/api/reports?month=${encodeURIComponent(month)}` : '/api/reports';
      const res = await fetch(url);
      const result = await res.json();
      if (res.ok && result.success) {
        setData(result);
        if (!selectedMonth && result.reportMonth) {
          setSelectedMonth(result.reportMonth);
        }
      } else {
        setLoadError(result.error || 'Failed to generate management reports.');
      }
    } catch {
      setLoadError('Network error while generating management report.');
    } finally {
      setLoading(false);
    }
  };

  const monthOptions = useMemo(() => {
    if (!data) return [];
    const list = [...(data.availableMonths || [])];
    if (data.reportMonth && !list.includes(data.reportMonth)) {
      list.unshift(data.reportMonth);
    }
    return list;
  }, [data]);

  const downloadCsv = (filename: string, headers: string[], rows: unknown[][]) => {
    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const row of rows) {
      lines.push(row.map(escapeCsvCell).join(','));
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = (kind: 'fees' | 'occupancy' | 'pending' | 'admissions' = 'fees') => {
    if (!data) return;
    const monthSlug = data.reportMonth.replace(/\s+/g, '_');

    if (kind === 'occupancy') {
      downloadCsv(
        `Occupancy_Report_${monthSlug}.csv`,
        ['Room Number', 'Floor', 'Total Beds', 'Occupied Beds', 'Available Beds', 'Assigned Residents'],
        data.occupancy.roomDetails.map((r) => [
          r.roomNumber,
          r.floor,
          r.totalBeds,
          r.occupiedBeds,
          r.availableBeds,
          r.occupants || 'Vacant',
        ])
      );
      return;
    }

    if (kind === 'pending') {
      downloadCsv(
        `Pending_Fees_Report_${monthSlug}.csv`,
        ['Student ID', 'Resident Name', 'Phone', 'Room', 'Bed', 'Month', 'Billed', 'Paid', 'Balance Due', 'Due Date', 'Status'],
        (data.fees.pendingFees || []).map((r) => [
          r.studentId,
          r.studentName,
          r.phone,
          r.room,
          r.bed,
          r.month,
          r.amount,
          r.amountPaid,
          r.balance,
          formatDate(r.dueDate),
          r.status,
        ])
      );
      return;
    }

    if (kind === 'admissions') {
      downloadCsv(
        `Admissions_Report_${monthSlug}.csv`,
        ['Student ID', 'Full Name', 'Phone', 'Email', 'College', 'Course', 'Room', 'Bed', 'Admission Date', 'Monthly Fee', 'Security Deposit', 'Status'],
        (data.students.admissions || []).map((s) => [
          s.studentId,
          s.fullName,
          s.phone,
          s.email,
          s.collegeName,
          s.course,
          s.room,
          s.bed,
          formatDate(s.joiningDate),
          s.monthlyFee,
          s.securityDeposit,
          s.status,
        ])
      );
      return;
    }

    downloadCsv(
      `Monthly_Fee_Report_${monthSlug}.csv`,
      ['Student ID', 'Resident Name', 'Room', 'Bed', 'Expected Fee', 'Paid Amount', 'Balance Due', 'Status', 'Payment Date', 'Method'],
      data.fees.paymentRecords.map((r) => [
        r.studentId,
        r.studentName,
        r.room,
        r.bed,
        r.amount,
        r.amountPaid,
        Math.max(0, r.amount - r.amountPaid),
        r.status,
        r.paymentDate ? formatDate(r.paymentDate) : 'Pending',
        r.method,
      ])
    );
  };

  if (loading && !data) {
    return (
      <div className="space-y-6 pb-8">
        <div className="glass-card rounded-3xl h-24 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card rounded-3xl h-40 animate-pulse" />
          ))}
        </div>
        <div className="glass-card rounded-3xl h-80 animate-pulse" />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center max-w-xl mx-auto my-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl glass-tint-rose flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold glass-text">Report Generation Failed</h2>
        <p className="text-sm glass-muted">{loadError || 'Unable to compute report metrics right now.'}</p>
        <button
          type="button"
          onClick={() => fetchReport(selectedMonth)}
          className="glass-btn-primary inline-flex items-center px-5 py-2.5 text-sm font-bold rounded-xl"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry Report
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header (Screen) */}
      <div className="glass-card rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl glass-tint-indigo shadow-lg">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold glass-text tracking-tight">Analytics & Official Reports</h1>
            <p className="text-sm glass-muted mt-0.5">
              Live occupancy, monthly fee realization, and resident demographic statements.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Calendar className="w-4 h-4 glass-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedMonth || data.reportMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="glass-input pl-9 pr-4 py-2.5 text-sm font-bold rounded-xl outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleExportCSV('occupancy')}
            className="glass-pill inline-flex items-center px-3 py-2 text-xs font-bold rounded-xl"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-blue-400" />
            Occupancy CSV
          </button>

          <button
            type="button"
            onClick={() => handleExportCSV('fees')}
            className="glass-pill inline-flex items-center px-3 py-2 text-xs font-bold rounded-xl"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
            Fees CSV
          </button>

          <button
            type="button"
            onClick={() => handleExportCSV('pending')}
            className="glass-pill inline-flex items-center px-3 py-2 text-xs font-bold rounded-xl"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
            Pending CSV
          </button>

          <button
            type="button"
            onClick={() => handleExportCSV('admissions')}
            className="glass-pill inline-flex items-center px-3 py-2 text-xs font-bold rounded-xl"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-purple-400" />
            Admissions CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="glass-btn-primary inline-flex items-center px-4 py-2.5 text-sm font-bold rounded-xl"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print Report
          </button>
        </div>
      </div>

      {/* Print Statement Letterhead */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-slate-900">{data.hostelSettings.hostelName}</h1>
            <p className="text-sm text-slate-700 mt-0.5">{data.hostelSettings.address}</p>
            <p className="text-xs text-slate-600 mt-0.5">Helpline: {data.hostelSettings.phone}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold uppercase tracking-wider text-slate-900">Monthly Operational Statement</p>
            <p className="text-base font-bold text-slate-800">{data.reportMonth}</p>
            <p className="text-xs text-slate-600">Printed on {formatDate(new Date().toISOString())}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass-card rounded-2xl p-2 flex flex-wrap gap-2 print:hidden">
        {[
          { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
          { id: 'occupancy', label: 'Occupancy Report', icon: BedDouble },
          { id: 'fees', label: `Fee Collection (${data.reportMonth})`, icon: IndianRupee },
          { id: 'pending', label: `Pending Fees (${(data.fees.pendingFees || []).length})`, icon: AlertCircle },
          { id: 'admissions', label: 'Admissions & Directory', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                active ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Executive Summary KPI Cards (Visible in Overview + Print) */}
      {(activeTab === 'overview' || activeTab === 'occupancy' || activeTab === 'fees' || activeTab === 'pending' || activeTab === 'admissions') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Occupancy Summary */}
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider glass-muted">Occupancy Rate</span>
              <span className="p-2 rounded-xl glass-tint-blue">
                <BedDouble className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-black glass-text">{data.occupancy.rate}%</p>
              <p className="text-xs font-bold glass-subtext">
                {data.occupancy.occupiedBeds} / {data.occupancy.totalBeds} Beds
              </p>
            </div>
            <div className="w-full h-2.5 rounded-full glass-inset overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                style={{ width: `${Math.min(100, data.occupancy.rate)}%` }}
              />
            </div>
            <p className="text-xs glass-muted">
              {data.occupancy.availableBeds} vacant bed(s) across {data.occupancy.totalRooms} rooms
            </p>
          </div>

          {/* Fee Realization Summary */}
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider glass-muted">
                Fee Collection ({data.reportMonth})
              </span>
              <span className="p-2 rounded-xl glass-tint-emerald">
                <IndianRupee className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-black text-emerald-400">{data.fees.collectionRate}%</p>
              <p className="text-xs font-bold glass-subtext">
                {formatCurrency(data.fees.totalCollected)} / {formatCurrency(data.fees.totalExpected)}
              </p>
            </div>
            <div className="w-full h-2.5 rounded-full glass-inset overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                style={{ width: `${Math.min(100, data.fees.collectionRate)}%` }}
              />
            </div>
            <p className="text-xs glass-muted">
              Pending: <strong className="text-amber-400">{formatCurrency(data.fees.totalPending)}</strong> | Overdue:{' '}
              <strong className="text-rose-400">{formatCurrency(data.fees.overdueAmount)}</strong>
            </p>
          </div>

          {/* Resident Status Summary */}
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider glass-muted">Resident Headcount</span>
              <span className="p-2 rounded-xl glass-tint-purple">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-black glass-text">{data.students.total}</p>
              <p className="text-xs font-bold text-emerald-400">{data.students.active} Active</p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="glass-inset rounded-xl p-2 text-center">
                <p className="text-[10px] font-bold uppercase glass-muted">Active</p>
                <p className="text-sm font-black text-emerald-400">{data.students.active}</p>
              </div>
              <div className="glass-inset rounded-xl p-2 text-center">
                <p className="text-[10px] font-bold uppercase glass-muted">Notice</p>
                <p className="text-sm font-black text-amber-400">{data.students.notice}</p>
              </div>
              <div className="glass-inset rounded-xl p-2 text-center">
                <p className="text-[10px] font-bold uppercase glass-muted">Alumni</p>
                <p className="text-sm font-black glass-subtext">{data.students.left}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Room Occupancy Breakdown Table */}
      {(activeTab === 'overview' || activeTab === 'occupancy') && (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Building2 className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-extrabold glass-text">Room & Bed Occupancy Audit</h2>
            </div>
            <span className="text-xs font-bold glass-muted">{data.occupancy.roomDetails.length} Rooms</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-5">Room</th>
                  <th className="py-3 px-5">Floor</th>
                  <th className="py-3 px-5 text-center">Capacity</th>
                  <th className="py-3 px-5 text-center">Occupied</th>
                  <th className="py-3 px-5 text-center">Vacant</th>
                  <th className="py-3 px-5">Assigned Residents</th>
                </tr>
              </thead>
              <tbody>
                {data.occupancy.roomDetails.map((room) => (
                  <tr key={room.roomNumber} className="glass-table-row text-sm">
                    <td className="py-3.5 px-5 font-extrabold glass-text">Room {room.roomNumber}</td>
                    <td className="py-3.5 px-5 glass-subtext">Floor {room.floor}</td>
                    <td className="py-3.5 px-5 text-center font-semibold glass-text">{room.totalBeds}</td>
                    <td className="py-3.5 px-5 text-center font-bold text-indigo-400">{room.occupiedBeds}</td>
                    <td className="py-3.5 px-5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          room.availableBeds > 0 ? 'glass-tint-emerald' : 'glass-inset glass-muted'
                        }`}
                      >
                        {room.availableBeds}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs glass-subtext">
                      {room.occupants || <span className="glass-muted italic">Unassigned / Fully Vacant</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Monthly Fee Ledger */}
      {(activeTab === 'overview' || activeTab === 'fees') && (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <IndianRupee className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-extrabold glass-text">Fee Ledger — {data.reportMonth}</h2>
            </div>
            <span className="text-xs font-bold glass-muted">{data.fees.paymentRecords.length} Records</span>
          </div>
          {data.fees.paymentRecords.length === 0 ? (
            <div className="p-8 text-center text-sm glass-muted">
              No fee billing records found for {data.reportMonth}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-5">Resident</th>
                    <th className="py-3 px-5">Room / Bed</th>
                    <th className="py-3 px-5 text-right">Billed</th>
                    <th className="py-3 px-5 text-right">Paid</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5">Method & Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.fees.paymentRecords.map((p, idx) => (
                    <tr key={`${p.studentId}-${idx}`} className="glass-table-row text-sm">
                      <td className="py-3.5 px-5">
                        <p className="font-bold glass-text">{p.studentName}</p>
                        <p className="text-xs font-mono glass-muted">{p.studentId}</p>
                      </td>
                      <td className="py-3.5 px-5 text-xs glass-subtext">
                        Room {p.room} • {p.bed}
                      </td>
                      <td className="py-3.5 px-5 text-right font-semibold glass-text">{formatCurrency(p.amount)}</td>
                      <td className="py-3.5 px-5 text-right font-bold text-emerald-400">
                        {formatCurrency(p.amountPaid)}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={p.status} />
                      </td>
                      <td className="py-3.5 px-5 text-xs glass-subtext">
                        {p.method} {p.paymentDate ? `• ${formatDate(p.paymentDate)}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Pending & Overdue Fees Report */}
      {(activeTab === 'overview' || activeTab === 'pending') && (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-extrabold glass-text">Pending & Overdue Fee Report — {data.reportMonth}</h2>
            </div>
            <button
              type="button"
              onClick={() => handleExportCSV('pending')}
              className="glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
              Download Pending CSV
            </button>
          </div>
          {!data.fees.pendingFees || data.fees.pendingFees.length === 0 ? (
            <div className="p-8 text-center text-sm glass-muted">
              No pending or overdue fees for {data.reportMonth}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-5">Resident</th>
                    <th className="py-3 px-5">Phone</th>
                    <th className="py-3 px-5">Room / Bed</th>
                    <th className="py-3 px-5 text-right">Balance Due</th>
                    <th className="py-3 px-5">Due Date</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.fees.pendingFees.map((p, idx) => (
                    <tr key={`${p.studentId}-pend-${idx}`} className="glass-table-row text-sm">
                      <td className="py-3 px-5">
                        <p className="font-bold glass-text">{p.studentName}</p>
                        <p className="text-xs font-mono glass-muted">{p.studentId}</p>
                      </td>
                      <td className="py-3 px-5 text-xs glass-subtext">{p.phone}</td>
                      <td className="py-3 px-5 text-xs glass-subtext">Room {p.room} • {p.bed}</td>
                      <td className="py-3 px-5 text-right font-bold text-rose-400">{formatCurrency(p.balance)}</td>
                      <td className="py-3 px-5 text-xs glass-subtext">{formatDate(p.dueDate)}</td>
                      <td className="py-3 px-5"><Badge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Admissions Report & College Demographics */}
      {(activeTab === 'overview' || activeTab === 'admissions') && (
        <div className="space-y-6">
          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b glass-divider glass-inset flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-purple-400" />
                <h2 className="text-base font-extrabold glass-text">Student Admissions Report</h2>
              </div>
              <button
                type="button"
                onClick={() => handleExportCSV('admissions')}
                className="glass-pill inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-xl"
              >
                <Download className="w-3.5 h-3.5 mr-1.5 text-purple-400" />
                Download Admissions CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="glass-table-head text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-5">Resident</th>
                    <th className="py-3 px-5">College &amp; Course</th>
                    <th className="py-3 px-5">Room / Bed</th>
                    <th className="py-3 px-5">Admission Date</th>
                    <th className="py-3 px-5 text-right">Monthly Fee</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.students.admissions || []).map((s) => (
                    <tr key={s.studentId} className="glass-table-row text-sm">
                      <td className="py-3 px-5">
                        <p className="font-bold glass-text">{s.fullName}</p>
                        <p className="text-xs font-mono glass-muted">{s.studentId}</p>
                      </td>
                      <td className="py-3 px-5 text-xs glass-subtext">
                        {s.collegeName} • {s.course}
                      </td>
                      <td className="py-3 px-5 text-xs glass-subtext">Room {s.room} • {s.bed}</td>
                      <td className="py-3 px-5 text-xs glass-subtext">{formatDate(s.joiningDate)}</td>
                      <td className="py-3 px-5 text-right font-bold glass-text">{formatCurrency(s.monthlyFee)}</td>
                      <td className="py-3 px-5"><Badge status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center space-x-2 mb-4">
            <GraduationCap className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-extrabold glass-text">Active Resident Institution Breakdown</h2>
          </div>
          {data.students.collegeBreakdown.length === 0 ? (
            <p className="text-sm glass-muted">No active resident college statistics available.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {data.students.collegeBreakdown.map((item) => (
                <div key={item.name} className="glass-inset rounded-2xl p-4 flex items-center justify-between">
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-bold glass-text truncate">{item.name}</p>
                    <p className="text-xs glass-muted mt-0.5">Enrolled residents</p>
                  </div>
                  <span className="glass-tint-indigo px-3 py-1 rounded-xl text-sm font-black shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
}
