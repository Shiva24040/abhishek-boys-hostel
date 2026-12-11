import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser, validateIndianPhone } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function findOwnedStudent(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>, withDetails: boolean) {
  if (user.studentId) {
    return prisma.student.findUnique({
      where: { id: user.studentId },
      ...(withDetails
        ? {
            include: {
              room: true,
              bed: true,
              payments: {
                orderBy: [{ year: 'desc' }, { monthIndex: 'desc' }],
                include: { receipt: true },
              },
              receipts: {
                orderBy: { paymentDate: 'desc' },
              },
              complaints: {
                orderBy: { createdAt: 'desc' },
                include: {
                  history: { orderBy: { createdAt: 'asc' } },
                },
              },
              bedAssignments: {
                orderBy: { assignedAt: 'desc' },
                include: { room: true, bed: true },
              },
              documents: true,
            },
          }
        : {}),
    });
  }

  return prisma.student.findFirst({
    where: {
      OR: [{ email: user.email }, ...(user.phone ? [{ phone: user.phone }] : [])],
    },
    ...(withDetails
      ? {
          include: {
            room: true,
            bed: true,
            payments: {
              orderBy: [{ year: 'desc' }, { monthIndex: 'desc' }],
              include: { receipt: true },
            },
            receipts: {
              orderBy: { paymentDate: 'desc' },
            },
            complaints: {
              orderBy: { createdAt: 'desc' },
              include: {
                history: { orderBy: { createdAt: 'asc' } },
              },
            },
            bedAssignments: {
              orderBy: { assignedAt: 'desc' },
              include: { room: true, bed: true },
            },
            documents: true,
          },
        }
      : {}),
  });
}

function buildDemoStudentProfile(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>) {
  const now = new Date();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const currentMonth = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = `${monthNames[prevDate.getMonth()]} ${prevDate.getFullYear()}`;

  return {
    student: {
      id: user.studentId || 'demo-student-record-1',
      studentId: 'ABH-2026-101',
      fullName: user.name || 'Sai Kiran Reddy',
      email: user.email,
      phone: user.phone || '+91 98765 12345',
      parentName: 'Venkat Reddy',
      parentPhone: '+91 98480 11223',
      collegeName: 'TRR College of Technology',
      course: 'B.Tech CSE',
      year: '2nd Year',
      branch: 'Computer Science',
      address: 'Meerpet X Road, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500097',
      emergencyContact: '+91 98480 11223',
      profilePhoto: user.avatar || null,
      status: 'ACTIVE',
      monthlyFee: 6500,
      joiningDate: new Date(now.getFullYear(), 6, 15).toISOString(),
      room: {
        id: 'demo-room-202',
        roomNumber: '202',
        floor: 2,
        totalBeds: 2,
        roomType: '2-Sharing',
        amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, Geyser, Wi-Fi',
      },
      bed: {
        id: 'demo-bed-202-1',
        bedNumber: 'Bed 1',
      },
      roommates: [
        {
          id: 'demo-roommate-1',
          fullName: 'Arjun Varma',
          collegeName: 'TRR College of Technology',
          course: 'B.Tech ECE',
          year: '2nd Year',
          bedNumber: 'Bed 2',
          phone: '+91 98490 55443',
        },
      ],
      payments: [
        {
          id: 'demo-pay-current',
          month: currentMonth,
          amount: 6500,
          amountPaid: 0,
          dueDate: new Date(now.getFullYear(), now.getMonth(), 5).toISOString(),
          status: 'PENDING',
          paymentMethod: null,
          paymentDate: null,
          receipt: null,
        },
        {
          id: 'demo-pay-prev',
          month: prevMonth,
          amount: 6500,
          amountPaid: 6500,
          dueDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 5).toISOString(),
          status: 'PAID',
          paymentMethod: 'UPI',
          paymentDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 4).toISOString(),
          receipt: {
            id: 'demo-receipt-prev',
            month: prevMonth,
            amount: 6500,
            transactionId: 'UTR429018472910',
            paymentMethod: 'UPI',
            paymentDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 4).toISOString(),
            status: 'APPROVED',
            adminNotes: 'Verified by Warden',
          },
        },
      ],
      receipts: [
        {
          id: 'demo-receipt-prev',
          month: prevMonth,
          amount: 6500,
          transactionId: 'UTR429018472910',
          paymentMethod: 'UPI',
          paymentDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 4).toISOString(),
          status: 'APPROVED',
          adminNotes: 'Verified by Warden',
        },
      ],
      complaints: [
        {
          id: 'demo-comp-1',
          title: 'Study table lamp socket loose',
          category: 'ELECTRICAL',
          priority: 'MEDIUM',
          status: 'IN_PROGRESS',
          description: 'Plug point near Bed 1 study table needs tightening.',
          resolutionNotes: 'Electrician scheduled for today evening.',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          history: [
            {
              id: 'h1',
              status: 'OPEN',
              note: 'Ticket raised by resident',
              createdAt: new Date(Date.now() - 86400000).toISOString(),
            },
            {
              id: 'h2',
              status: 'IN_PROGRESS',
              note: 'Assigned to hostel electrician',
              createdAt: new Date(Date.now() - 43200000).toISOString(),
            },
          ],
        },
      ],
    },
    user,
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (user.id.startsWith('demo-')) {
      return NextResponse.json({
        success: true,
        isDemoMode: true,
        ...buildDemoStudentProfile(user),
      });
    }

    const student = await findOwnedStudent(user, true);

    if (!student) {
      return NextResponse.json({ success: false, error: 'Student profile not found.' }, { status: 404 });
    }

    let roommates: any[] = [];
    if (student.roomId) {
      const peers = await prisma.student.findMany({
        where: {
          roomId: student.roomId,
          id: { not: student.id },
          status: { in: ['ACTIVE', 'NOTICE_PERIOD'] },
        },
        include: { bed: true },
        orderBy: { fullName: 'asc' },
      });
      roommates = peers.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        collegeName: p.collegeName,
        course: p.course,
        year: p.year,
        bedNumber: p.bed?.bedNumber || 'Assigned',
        phone: p.phone,
      }));
    }

    return NextResponse.json({
      success: true,
      student: {
        ...student,
        roommates,
      },
      user,
    });
  } catch (error: any) {
    console.error('Error fetching student profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch student profile' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    if (user.id.startsWith('demo-')) {
      const {
        fullName,
        dob,
        gender,
        collegeName,
        course,
        year,
        branch,
        phone,
        emergencyContact,
        address,
        city,
        district,
        state,
        pincode,
        parentName,
        parentPhone,
        profilePhoto,
      } = body;

      if (fullName !== undefined && String(fullName).trim().length < 2) {
        return NextResponse.json(
          { success: false, error: 'Full name must be at least 2 characters long.' },
          { status: 400 }
        );
      }

      if (phone !== undefined && String(phone).trim() !== '') {
        const phoneCheck = validateIndianPhone(String(phone));
        if (!phoneCheck.isValid) {
          return NextResponse.json(
            { success: false, error: 'Please enter a valid 10-digit Indian mobile number.' },
            { status: 400 }
          );
        }
      }

      return NextResponse.json({
        success: true,
        isDemoMode: true,
        message: 'Profile updated in demo session.',
        student: {
          ...buildDemoStudentProfile(user).student,
          ...(fullName !== undefined ? { fullName: String(fullName).trim() } : {}),
          ...(dob !== undefined ? { dob: dob || null } : {}),
          ...(gender !== undefined ? { gender } : {}),
          ...(collegeName !== undefined ? { collegeName: String(collegeName).trim() } : {}),
          ...(course !== undefined ? { course: String(course).trim() } : {}),
          ...(year !== undefined ? { year: String(year).trim() } : {}),
          ...(branch !== undefined ? { branch } : {}),
          ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
          ...(emergencyContact !== undefined ? { emergencyContact: String(emergencyContact).trim() } : {}),
          ...(address !== undefined ? { address: String(address).trim() } : {}),
          ...(city !== undefined ? { city: String(city).trim() } : {}),
          ...(district !== undefined ? { district: String(district).trim() } : {}),
          ...(state !== undefined ? { state: String(state).trim() } : {}),
          ...(pincode !== undefined ? { pincode: String(pincode).trim() } : {}),
          ...(parentName !== undefined ? { parentName: String(parentName).trim() } : {}),
          ...(parentPhone !== undefined ? { parentPhone: String(parentPhone).trim() } : {}),
          ...(profilePhoto !== undefined ? { profilePhoto } : {}),
        },
      });
    }

    const student = await findOwnedStudent(user, false);

    if (!student) {
      return NextResponse.json({ success: false, error: 'Student profile not found.' }, { status: 404 });
    }

    const {
      fullName,
      dob,
      gender,
      collegeName,
      course,
      year,
      branch,
      phone,
      emergencyContact,
      address,
      city,
      district,
      state,
      pincode,
      parentName,
      parentPhone,
      profilePhoto,
    } = body;

    let cleanFullName = student.fullName;
    if (fullName !== undefined) {
      const trimmedName = String(fullName).trim();
      if (trimmedName.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Full name must be at least 2 characters long.' },
          { status: 400 }
        );
      }
      cleanFullName = trimmedName;
    }

    let nextPhone = student.phone;
    if (phone !== undefined && String(phone).trim() !== '' && String(phone).trim() !== student.phone) {
      const phoneCheck = validateIndianPhone(String(phone));
      if (!phoneCheck.isValid) {
        return NextResponse.json(
          { success: false, error: 'Please enter a valid 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }
      const duplicatePhone = await prisma.user.findFirst({
        where: {
          id: { not: user.id },
          OR: [{ phone: phoneCheck.normalized }, { phone: phoneCheck.display }],
        },
      });
      if (duplicatePhone) {
        return NextResponse.json(
          { success: false, error: 'This mobile number is already linked to another account.' },
          { status: 409 }
        );
      }
      nextPhone = phoneCheck.display;
    }

    let parsedDob = student.dob;
    if (dob !== undefined) {
      if (dob === '' || dob === null) {
        parsedDob = null;
      } else {
        const d = new Date(dob);
        if (!isNaN(d.getTime())) parsedDob = d;
      }
    }

    const updatedStudent = await prisma.$transaction(async (tx) => {
      const updated = await tx.student.update({
        where: { id: student.id },
        data: {
          fullName: cleanFullName,
          dob: parsedDob,
          gender: gender || student.gender,
          collegeName: collegeName !== undefined ? String(collegeName).trim() || student.collegeName : student.collegeName,
          course: course !== undefined ? String(course).trim() || student.course : student.course,
          year: year !== undefined ? String(year).trim() || student.year : student.year,
          branch: branch !== undefined ? branch : student.branch,
          phone: nextPhone,
          emergencyContact:
            emergencyContact !== undefined ? String(emergencyContact).trim() : student.emergencyContact,
          address: address !== undefined ? String(address).trim() : student.address,
          city: city !== undefined ? String(city).trim() : student.city,
          district: district !== undefined ? String(district).trim() : student.district,
          state: state !== undefined ? String(state).trim() : student.state,
          pincode: pincode !== undefined ? String(pincode).trim() : student.pincode,
          parentName: parentName !== undefined ? String(parentName).trim() : student.parentName,
          parentPhone: parentPhone !== undefined ? String(parentPhone).trim() : student.parentPhone,
          profilePhoto: profilePhoto !== undefined ? profilePhoto : student.profilePhoto,
        },
        include: {
          room: true,
          bed: true,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: {
          name: cleanFullName,
          phone: nextPhone,
          ...(nextPhone !== user.phone ? { phoneVerified: null } : {}),
          ...(profilePhoto !== undefined ? { avatar: profilePhoto } : {}),
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully.',
      student: updatedStudent,
    });
  } catch (error: any) {
    console.error('Error updating student profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 });
  }
}
