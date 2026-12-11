const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const path = require('path');

const absDbPath = path.resolve(__dirname, 'dev.db').replace(/\\/g, '/');
const envUrl = process.env.DATABASE_URL;
const resolvedDbUrl = envUrl && !envUrl.startsWith('file:') ? envUrl : `file:${absDbPath}`;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: resolvedDbUrl,
    },
  },
});

async function syncRelationalBackfill() {
  // Backfill profiles from users
  const users = await prisma.user.findMany({ include: { profile: true } });
  for (const u of users) {
    if (!u.profile) {
      await prisma.profile.create({
        data: {
          userId: u.id,
          supabaseUserId: u.supabaseUserId || null,
          fullName: u.name,
          email: u.email,
          phone: u.phone || null,
          avatarUrl: u.avatar || null,
          role: u.role || 'STUDENT',
          isActive: u.isActive,
        },
      }).catch(() => {});
    }
  }

  // Backfill active bed_assignments for students with assigned roomId & bedId
  const assignedStudents = await prisma.student.findMany({
    where: { roomId: { not: null }, bedId: { not: null } },
  });
  for (const s of assignedStudents) {
    const existingAssignment = await prisma.bedAssignment.findFirst({
      where: { studentId: s.id, bedId: s.bedId, isActive: true },
    });
    if (!existingAssignment && s.roomId && s.bedId) {
      await prisma.bedAssignment.create({
        data: {
          studentId: s.id,
          roomId: s.roomId,
          bedId: s.bedId,
          assignedAt: s.joiningDate || s.createdAt,
          isActive: true,
          assignedBy: 'System Migration',
          notes: 'Synced from existing room/bed allocation',
        },
      }).catch(() => {});
    }
  }

  // Backfill fee_records from payments
  const payments = await prisma.payment.findMany();
  for (const pay of payments) {
    const existingFee = await prisma.feeRecord.findFirst({
      where: { OR: [{ paymentId: pay.id }, { studentId: pay.studentId, month: pay.month }] },
    });
    if (!existingFee) {
      await prisma.feeRecord.create({
        data: {
          studentId: pay.studentId,
          paymentId: pay.id,
          month: pay.month,
          monthIndex: pay.monthIndex,
          year: pay.year,
          amountDue: pay.amount,
          amountPaid: pay.amountPaid,
          dueDate: pay.dueDate,
          status: pay.status,
        },
      }).catch(() => {});
    }
  }

  // Backfill complaint_history for complaints without history
  const complaints = await prisma.complaint.findMany({ include: { history: true } });
  for (const c of complaints) {
    if (!c.history || c.history.length === 0) {
      await prisma.complaintHistory.create({
        data: {
          complaintId: c.id,
          status: 'OPEN',
          note: 'Complaint logged',
          changedBy: c.studentName,
          createdAt: c.createdAt,
        },
      }).catch(() => {});
      if (c.status !== 'OPEN') {
        await prisma.complaintHistory.create({
          data: {
            complaintId: c.id,
            status: c.status,
            note: c.resolutionNotes || `Status updated to ${c.status}`,
            changedBy: 'Admin',
            createdAt: c.resolvedAt || c.updatedAt,
          },
        }).catch(() => {});
      }
    }
  }
}

async function main() {
  const userCount = await prisma.user.count().catch(() => 0);
  if (userCount > 0) {
    console.log(`Database already populated with ${userCount} users. Preserving existing data & syncing hostel defaults.`);
    // Ensure authorized Admin account maheshholkunde@gmail.com exists and remove any legacy admin accounts
    const authorizedAdminEmail = (process.env.ADMIN_EMAIL || 'maheshholkunde@gmail.com').toLowerCase().trim();
    await prisma.user.deleteMany({
      where: { role: 'ADMIN', email: { not: authorizedAdminEmail } },
    }).catch(() => {});

    const existingAuthAdmin = await prisma.user.findUnique({ where: { email: authorizedAdminEmail } }).catch(() => null);
    if (!existingAuthAdmin) {
      await prisma.user.create({
        data: {
          name: process.env.ADMIN_NAME || 'Mahesh',
          email: authorizedAdminEmail,
          username: 'admin',
          passwordHash: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Holkunde@5083', 10),
          role: 'ADMIN',
          phone: '+91 76589 18627',
          emailVerified: new Date(),
          phoneVerified: new Date(),
          authProvider: 'credentials',
        },
      }).catch(() => {});
    } else if (existingAuthAdmin.role !== 'ADMIN' || existingAuthAdmin.phone !== '+91 76589 18627') {
      await prisma.user.update({
        where: { id: existingAuthAdmin.id },
        data: { role: 'ADMIN', phone: '+91 76589 18627' },
      }).catch(() => {});
    }

    // Ensure payment setting exists and migrate old placeholder UPI
    const paySetting = await prisma.paymentSetting.findFirst().catch(() => null);
    if (!paySetting) {
      await prisma.paymentSetting.create({
        data: {
          upiId: 'aice1@ibl',
          phoneNumber: '7658918627',
          paymentName: 'Abhishek Boys Hostel',
          qrCodeUrl: '/images/phonepe-qr.jpg',
          instructions: 'Scan the PhonePe QR or pay via UPI ID aice1@ibl (+91 76589 18627 - HOLKUNDE MAHESH). Submit your UTR / Transaction ID for verification.',
          isActive: true,
        },
      }).catch(() => {});
    } else if (
      paySetting.upiId !== 'aice1@ibl' ||
      paySetting.phoneNumber !== '7658918627' ||
      !paySetting.qrCodeUrl ||
      paySetting.qrCodeUrl.includes('api.qrserver.com')
    ) {
      await prisma.paymentSetting.update({
        where: { id: paySetting.id },
        data: {
          upiId: 'aice1@ibl',
          phoneNumber: '7658918627',
          qrCodeUrl: '/images/phonepe-qr.jpg',
          instructions: 'Scan the PhonePe QR or pay via UPI ID aice1@ibl (+91 76589 18627 - HOLKUNDE MAHESH). Submit your UTR / Transaction ID for verification.',
        },
      }).catch(() => {});
    }

    // Upgrade old placeholder HostelSetting if present
    const existingHostelSetting = await prisma.hostelSetting.findFirst().catch(() => null);
    if (
      existingHostelSetting &&
      (/knowledge park|greater noida/i.test(existingHostelSetting.address) ||
        existingHostelSetting.phone !== '+91 76589 18627' ||
        existingHostelSetting.email !== 'maheshholkunde@gmail.com' ||
        existingHostelSetting.upiId !== 'aice1@ibl')
    ) {
      await prisma.hostelSetting.update({
        where: { id: existingHostelSetting.id },
        data: {
          hostelName: 'Abhishek Boys Hostel',
          tagline: 'Your Home Away From Home',
          address: 'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road, Hyderabad – 500097 (5 mins from TRR College of Technology & close to Badangpet)',
          phone: '+91 76589 18627',
          email: 'maheshholkunde@gmail.com',
          defaultMonthlyFee: 5500,
          upiId: 'aice1@ibl',
          bankAccount: 'Abhishek Boys Hostel — UPI: aice1@ibl • Meerpet X Road, Hyderabad',
        },
      }).catch(() => {});
    }

    // Upgrade old North Indian menu to Homely Telugu Food if Poha/Rajma placeholder is still present
    const mondayMenu = await prisma.mealMenu.findUnique({ where: { dayOfWeek: 'Monday' } }).catch(() => null);
    if (mondayMenu && /poha|rajma/i.test(mondayMenu.breakfast + mondayMenu.lunch)) {
      const teluguMenu = [
        {
          dayOfWeek: 'Monday',
          breakfast: 'Soft Idli, Medu Vada, Peanut & Coconut Chutney, Hot Sambar, Tea / Milk',
          lunch: 'Steamed Rice, Tomato Pappu (Dal), Bendakaya Fry, Sambar, Rasam, Fresh Curd',
          snacks: 'Crispy Punugulu with Ginger Chutney, Hot Masala Tea',
          dinner: 'Chapati, Steamed Rice, Aloo Kurma, Sambar, Buttermilk',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Tuesday',
          breakfast: 'Pesarattu (Green Moong Dosa) with Ginger Chutney, Upma, Tea / Coffee',
          lunch: 'Steamed Rice, Palakura Pappu, Dondakaya Fry, Sambar, Pickle, Curd',
          snacks: 'Onion Pakoda, Evening Filter Tea',
          dinner: 'Phulka Chapati, Rice, Egg Curry / Paneer Masala, Rasam, Curd',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Wednesday',
          breakfast: 'Masala Dosa / Plain Dosa, Coconut Chutney, Allam Chutney, Tea / Milk',
          lunch: 'Steamed Rice, Gongura Pappu, Chicken Curry / Veg Kurma, Sambar, Curd',
          snacks: 'Mirchi Bajji with Onion Topping, Ginger Tea',
          dinner: 'Chapati, Steamed Rice, Gutti Vankaya Curry, Dal Tadka, Buttermilk',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Thursday',
          breakfast: 'Puri with Aloo Bhaji, Chutney, Tea / Coffee',
          lunch: 'Steamed Rice, Dosakaya Pappu, Cabbage Fry, Sambar, Papad, Curd',
          snacks: 'Samosa with Tamarind Chutney, Masala Chai',
          dinner: 'Chapati, Veg Fried Rice / Steamed Rice, Mixed Veg Curry, Dal, Curd',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Friday',
          breakfast: 'Mysore Bonda, Idli, Peanut Chutney, Sambar, Tea / Milk',
          lunch: 'Steamed Rice, Mudda Pappu with Avakaya, Beerakaya Curry, Rasam, Curd',
          snacks: 'Boiled Sweet Corn / Biscuits, Hot Tea',
          dinner: 'Chapati, Steamed Rice, Boiled Egg Masala / Kadhai Paneer, Sambar, Curd',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Saturday',
          breakfast: 'Rava Upma, Vada, Coconut Chutney, Sambar, Tea / Coffee',
          lunch: 'Steamed Rice, Spinach Dal, Potato Fry, Tomato Rasam, Fryums, Curd',
          snacks: 'Bhel Puri / Onion Samosa, Cutting Chai',
          dinner: 'Chapati, Bagara Rice, Chana Masala, Dal Fry, Curd',
          isSpecialDay: false,
        },
        {
          dayOfWeek: 'Sunday',
          breakfast: 'Special Onion Uthappam / Masala Dosa, Peanut Chutney, Sambar, Coffee',
          lunch: 'Hyderabadi Chicken Dum Biryani / Paneer Biryani, Mirchi Ka Salan, Raita, Sweet',
          snacks: 'Bread Bajji / Veg Puff, Masala Tea',
          dinner: 'Light Jeera Rice / Chapati, Dal Tadka, Rasam, Curd',
          isSpecialDay: true,
          notes: 'Sunday Special: Hyderabadi Biryani & Paneer Feast',
        },
      ];
      for (const m of teluguMenu) {
        await prisma.mealMenu.upsert({
          where: { dayOfWeek: m.dayOfWeek },
          update: m,
          create: m,
        }).catch(() => {});
      }
    }

    // Ensure at least one 1-Sharing room exists in DB
    const singleRoom = await prisma.room.findFirst({ where: { totalBeds: 1 } }).catch(() => null);
    if (!singleRoom) {
      const existing104 = await prisma.room.findUnique({ where: { roomNumber: '104' } }).catch(() => null);
      if (!existing104) {
        const rm = await prisma.room.create({
          data: {
            roomNumber: '104',
            floor: 1,
            totalBeds: 1,
            roomType: '1-Sharing',
            amenities: 'Single Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Washroom, Geyser, Wi-Fi',
          },
        }).catch(() => null);
        if (rm) {
          await prisma.bed.create({
            data: { bedNumber: 'Bed 1', roomId: rm.id, isOccupied: false },
          }).catch(() => {});
        }
      }
    }
    const noticeCount = await prisma.hostelNotice.count().catch(() => 0);
    if (noticeCount === 0) {
      await prisma.hostelNotice.createMany({
        data: [
          {
            title: 'Monthly Fee Due Reminder - November 2026',
            description: 'Dear Residents, monthly hostel fees for November 2026 are due on the 5th. Please transfer via UPI and upload your receipt in the Student Portal.',
            category: 'FEE_REMINDER',
            priority: 'IMPORTANT',
            isActive: true,
            createdBy: 'Mahesh (Chief Warden)',
          },
          {
            title: 'Strict 10:00 PM Main Gate Curfew',
            description: 'All residents must enter the hostel premises before 10:00 PM. Prior written permission from the Chief Warden is mandatory for late entry.',
            category: 'RULES',
            priority: 'URGENT',
            isActive: true,
            createdBy: 'Chief Warden',
          },
        ],
      }).catch(() => {});
    }
    await syncRelationalBackfill().catch((err) => console.warn('Backfill warning:', err.message));
    return;
  }

  console.log('Database empty. Seeding initial records...');
  // Clean all tables
  await prisma.verificationToken.deleteMany().catch(() => {});
  await prisma.document.deleteMany().catch(() => {});
  await prisma.notification.deleteMany().catch(() => {});
  await prisma.visitor.deleteMany().catch(() => {});
  await prisma.expense.deleteMany().catch(() => {});
  await prisma.mealMenu.deleteMany().catch(() => {});
  await prisma.complaint.deleteMany().catch(() => {});
  await prisma.receipt.deleteMany().catch(() => {});
  await prisma.payment.deleteMany().catch(() => {});
  await prisma.user.deleteMany().catch(() => {});
  await prisma.student.deleteMany().catch(() => {});
  await prisma.bed.deleteMany().catch(() => {});
  await prisma.room.deleteMany().catch(() => {});
  await prisma.hostelSetting.deleteMany().catch(() => {});
  await prisma.paymentSetting.deleteMany().catch(() => {});
  await prisma.hostelNotice.deleteMany().catch(() => {});
  await prisma.announcement.deleteMany().catch(() => {});

    console.log('Creating Payment Settings...');
    await prisma.paymentSetting.create({
      data: {
        upiId: 'aice1@ibl',
        phoneNumber: '7658918627',
        paymentName: 'Abhishek Boys Hostel',
        qrCodeUrl: '/images/phonepe-qr.jpg',
        instructions: 'Scan the PhonePe QR or pay via UPI ID aice1@ibl (+91 76589 18627 - HOLKUNDE MAHESH). Submit your UTR / Transaction ID for verification.',
        isActive: true,
      },
    });

    console.log('Creating Hostel Settings...');
  await prisma.hostelSetting.create({
    data: {
      id: 'default',
      hostelName: 'Abhishek Boys Hostel',
      tagline: 'Your Home Away From Home',
      address: 'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road, Hyderabad – 500097 (5 mins from TRR College of Technology & close to Badangpet)',
      phone: '+91 76589 18627',
      email: 'maheshholkunde@gmail.com',
      defaultMonthlyFee: 5500,
      feeDueDay: 5,
      currency: '₹',
      upiId: 'aice1@ibl',
      bankAccount: 'Abhishek Boys Hostel — UPI: aice1@ibl • Meerpet X Road, Hyderabad',
      rulesText: `1. Entry & Exit Timings: The hostel gate closes strictly at 10:00 PM. Late entry requires prior written permission from the Chief Warden.
2. Cleanliness: Keep your rooms, corridors, and washrooms clean. Do not stick posters on walls.
3. Visitors: Outside guests or female visitors are strictly prohibited inside resident rooms. They may meet in the visitor lounge until 7:00 PM.
4. Substance Prohibition: Consumption of alcohol, tobacco, smoking, or any narcotics is strictly prohibited with zero tolerance (immediate expulsion).
5. Quiet Hours: Maintain strict silence between 10:30 PM and 6:00 AM to allow students to study and rest.
6. Electrical Appliances: High-wattage heaters, induction stoves, and immersion rods are not permitted in rooms.
7. Fee Deadlines: Monthly hostel fees are due on or before the 5th of every month.
8. Vacating Notice: A minimum of 30 days prior written notice is mandatory before vacating the hostel to claim the security deposit.`,
    },
  });

  console.log('Creating System Users...');
  const adminPasswordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Holkunde@5083', 10);
  const adminEmail = (process.env.ADMIN_EMAIL || 'maheshholkunde@gmail.com').toLowerCase();
  const adminPhone = '+91 76589 18627';
  const adminName = process.env.ADMIN_NAME || 'Mahesh';

  const adminUser = await prisma.user.create({
    data: {
      name: adminName,
      email: adminEmail,
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      phone: adminPhone,
      emailVerified: new Date(),
      phoneVerified: new Date(),
      authProvider: 'credentials',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    },
  });

  console.log('Creating Rooms and Beds...');
  const roomsData = [
    { roomNumber: '101', floor: 1, totalBeds: 3, roomType: '3-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, High-Speed Wi-Fi' },
    { roomNumber: '102', floor: 1, totalBeds: 3, roomType: '3-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, High-Speed Wi-Fi' },
    { roomNumber: '103', floor: 1, totalBeds: 2, roomType: '2-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, Geyser, Wi-Fi' },
    { roomNumber: '104', floor: 1, totalBeds: 1, roomType: '1-Sharing', amenities: 'Single Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Washroom, Geyser, Wi-Fi' },
    { roomNumber: '201', floor: 2, totalBeds: 3, roomType: '3-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, High-Speed Wi-Fi' },
    { roomNumber: '202', floor: 2, totalBeds: 2, roomType: '2-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, Geyser, Wi-Fi' },
    { roomNumber: '203', floor: 2, totalBeds: 2, roomType: '2-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, Geyser, Wi-Fi' },
    { roomNumber: '204', floor: 2, totalBeds: 1, roomType: '1-Sharing', amenities: 'Single Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Washroom, Geyser, Wi-Fi' },
    { roomNumber: '301', floor: 3, totalBeds: 3, roomType: '3-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, High-Speed Wi-Fi' },
    { roomNumber: '302', floor: 3, totalBeds: 2, roomType: '2-Sharing', amenities: 'Cot, Mattress, Personal Cupboard/Locker, Study Table, Attached Clean Washroom, Geyser, Wi-Fi' },
  ];

  const createdRooms = {};
  const createdBeds = {}; // key: `${roomNumber}-${bedNumber}`

  for (const r of roomsData) {
    const room = await prisma.room.create({
      data: {
        roomNumber: r.roomNumber,
        floor: r.floor,
        totalBeds: r.totalBeds,
        roomType: r.roomType,
        amenities: r.amenities,
      },
    });
    createdRooms[r.roomNumber] = room;

    for (let i = 1; i <= r.totalBeds; i++) {
      const bedNumber = `Bed ${i}`;
      const bed = await prisma.bed.create({
        data: {
          bedNumber: bedNumber,
          roomId: room.id,
          isOccupied: false,
        },
      });
      createdBeds[`${r.roomNumber}-${bedNumber}`] = bed;
    }
  }

  console.log('Creating Students and assigning beds...');
  const studentsList = [
    {
      studentId: 'ABH-2026-001',
      fullName: 'Ravi Kumar',
      phone: '+91 98112 34567',
      email: 'ravi.kumar@gmail.com',
      parentName: 'S. K. Kumar',
      parentPhone: '+91 94112 34567',
      collegeName: 'Galgotias College of Engg & Tech',
      course: 'B.Tech Computer Science',
      year: '3rd Year',
      roomNumber: '101',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-07-15'),
      address: 'House 14B, Civil Lines, Kanpur, UP',
      emergencyContact: '+91 94112 34567 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-002',
      fullName: 'Sai Teja',
      phone: '+91 98223 45678',
      email: 'sai.teja24@gmail.com',
      parentName: 'K. N. Rao',
      parentPhone: '+91 94223 45678',
      collegeName: 'Sharda University',
      course: 'B.Tech Information Technology',
      year: '2nd Year',
      roomNumber: '101',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-08-01'),
      address: 'Plot 88, Madhapur, Hyderabad, Telangana',
      emergencyContact: '+91 94223 45678 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PENDING',
    },
    {
      studentId: 'ABH-2026-003',
      fullName: 'Rahul Verma',
      phone: '+91 98334 56789',
      email: 'rahul.verma@outlook.com',
      parentName: 'Deepak Verma',
      parentPhone: '+91 94334 56789',
      collegeName: 'Bennett University',
      course: 'B.Tech AI & Data Science',
      year: '2nd Year',
      roomNumber: '101',
      bedNumber: 'Bed 3',
      joiningDate: new Date('2026-08-10'),
      address: 'Flat 302, Sector 14, Chandigarh',
      emergencyContact: '+91 94334 56789 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-004',
      fullName: 'Arjun Reddy',
      phone: '+91 98445 67890',
      email: 'arjun.reddy@gmail.com',
      parentName: 'Ramesh Reddy',
      parentPhone: '+91 94445 67890',
      collegeName: 'Galgotias University',
      course: 'B.Tech Mechanical Engg',
      year: '4th Year',
      roomNumber: '102',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-06-01'),
      address: 'Street 4, Banjara Hills, Hyderabad',
      emergencyContact: '+91 94445 67890 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'OVERDUE',
    },
    {
      studentId: 'ABH-2026-005',
      fullName: 'Kiran Kumar',
      phone: '+91 98556 78901',
      email: 'kiran.k@gmail.com',
      parentName: 'Venkatesh Kumar',
      parentPhone: '+91 94556 78901',
      collegeName: 'Noida Institute of Engg & Tech',
      course: 'MCA',
      year: '1st Year',
      roomNumber: '102',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-07-20'),
      address: '12th Cross, Indiranagar, Bengaluru, Karnataka',
      emergencyContact: '+91 94556 78901 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-006',
      fullName: 'Vivek Sharma',
      phone: '+91 98667 89012',
      email: 'vivek.sharma@yahoo.com',
      parentName: 'Anil Sharma',
      parentPhone: '+91 94667 89012',
      collegeName: 'Bennett University',
      course: 'B.Tech Electronics & Comm',
      year: '1st Year',
      roomNumber: '202',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-09-01'),
      address: 'Sector 62, Noida, UP',
      emergencyContact: '+91 94667 89012 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PENDING',
    },
    {
      studentId: 'ABH-2026-007',
      fullName: 'Aditya Patil',
      phone: '+91 98778 90123',
      email: 'aditya.patil@gmail.com',
      parentName: 'Sanjay Patil',
      parentPhone: '+91 94778 90123',
      collegeName: 'Galgotias University',
      course: 'B.Com Honors',
      year: '2nd Year',
      roomNumber: '103',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-08-15'),
      address: 'Kothrud, Pune, Maharashtra',
      emergencyContact: '+91 94778 90123 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-008',
      fullName: 'Pranav Joshi',
      phone: '+91 98889 01234',
      email: 'pranav.joshi@gmail.com',
      parentName: 'Mahesh Joshi',
      parentPhone: '+91 94889 01234',
      collegeName: 'Sharda University',
      course: 'BBA Finance',
      year: '2nd Year',
      roomNumber: '103',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-08-20'),
      address: 'Navrangpura, Ahmedabad, Gujarat',
      emergencyContact: '+91 94889 01234 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PARTIALLY_PAID',
    },
    {
      studentId: 'ABH-2026-009',
      fullName: 'Manish Gupta',
      phone: '+91 98990 12345',
      email: 'manish.gupta@gmail.com',
      parentName: 'Rajesh Gupta',
      parentPhone: '+91 94990 12345',
      collegeName: 'NIET Greater Noida',
      course: 'B.Tech CS (Data Science)',
      year: '3rd Year',
      roomNumber: '104',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-07-01'),
      address: 'Alambagh, Lucknow, UP',
      emergencyContact: '+91 94990 12345 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 6500,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-010',
      fullName: 'Rohit Sen',
      phone: '+91 99001 23456',
      email: 'rohit.sen@gmail.com',
      parentName: 'Subhash Sen',
      parentPhone: '+91 95001 23456',
      collegeName: 'NIET Greater Noida',
      course: 'B.Tech IT',
      year: '3rd Year',
      roomNumber: '104',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-07-05'),
      address: 'Salt Lake, Sector V, Kolkata, WB',
      emergencyContact: '+91 95001 23456 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 6500,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-011',
      fullName: 'Deepak Yadav',
      phone: '+91 99112 34567',
      email: 'deepak.y@gmail.com',
      parentName: 'Jagdish Yadav',
      parentPhone: '+91 95112 34567',
      collegeName: 'Galgotias College',
      course: 'B.Tech Civil Engg',
      year: '1st Year',
      roomNumber: '201',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-09-10'),
      address: 'Raja Mandi, Agra, UP',
      emergencyContact: '+91 95112 34567 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PENDING',
    },
    {
      studentId: 'ABH-2026-012',
      fullName: 'Aniket Singh',
      phone: '+91 99223 45678',
      email: 'aniket.singh@gmail.com',
      parentName: 'Suraj Singh',
      parentPhone: '+91 95223 45678',
      collegeName: 'Bennett University',
      course: 'BA Journalism',
      year: '2nd Year',
      roomNumber: '201',
      bedNumber: 'Bed 2',
      joiningDate: new Date('2026-08-01'),
      address: 'Boring Road, Patna, Bihar',
      emergencyContact: '+91 95223 45678 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      status: 'ACTIVE',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
    {
      studentId: 'ABH-2026-013',
      fullName: 'Aman Tiwari',
      phone: '+91 99334 56789',
      email: 'aman.tiwari@gmail.com',
      parentName: 'R. K. Tiwari',
      parentPhone: '+91 95334 56789',
      collegeName: 'Sharda University',
      course: 'B.Pharmacy',
      year: '4th Year',
      roomNumber: '203',
      bedNumber: 'Bed 1',
      joiningDate: new Date('2026-05-10'),
      address: 'Lanka, Varanasi, UP',
      emergencyContact: '+91 95334 56789 (Father)',
      profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
      status: 'NOTICE_PERIOD',
      monthlyFee: 5000,
      feeStatus: 'PAID',
    },
  ];

  const createdStudents = [];

  for (const s of studentsList) {
    const room = createdRooms[s.roomNumber];
    const bed = createdBeds[`${s.roomNumber}-${s.bedNumber}`];

    const student = await prisma.student.create({
      data: {
        studentId: s.studentId,
        fullName: s.fullName,
        phone: s.phone,
        email: s.email,
        parentName: s.parentName,
        parentPhone: s.parentPhone,
        collegeName: s.collegeName,
        course: s.course,
        year: s.year,
        roomId: room.id,
        bedId: bed.id,
        joiningDate: s.joiningDate,
        address: s.address,
        emergencyContact: s.emergencyContact,
        profilePhoto: s.profilePhoto,
        idProofType: 'Aadhaar Card',
        idProofUrl: null,
        status: s.status,
        monthlyFee: s.monthlyFee,
        securityDeposit: 5000,
      },
    });

    // Mark bed as occupied
    await prisma.bed.update({
      where: { id: bed.id },
      data: { isOccupied: true },
    });

    // Create student login user accounts for residents
    const studentPasswordHash = bcrypt.hashSync('StudentPassword@2026', 10);
    if (s.email) {
      await prisma.user.create({
        data: {
          name: s.fullName,
          email: s.email.toLowerCase(),
          username: s.email.split('@')[0],
          passwordHash: studentPasswordHash,
          role: 'STUDENT',
          phone: s.phone,
          studentId: student.id,
          emailVerified: new Date(),
          phoneVerified: new Date(),
          authProvider: 'credentials',
          avatar: s.profilePhoto,
        },
      });
    }

    // Generate monthly payment records
    // Months: August, September, October, November 2026
    const months = [
      { name: 'August 2026', idx: 8, due: new Date('2026-08-05') },
      { name: 'September 2026', idx: 9, due: new Date('2026-09-05') },
      { name: 'October 2026', idx: 10, due: new Date('2026-10-05') },
      { name: 'November 2026', idx: 11, due: new Date('2026-11-05') },
    ];

    for (const m of months) {
      let status = 'PAID';
      let amountPaid = s.monthlyFee;
      const monthStr = String(m.idx).padStart(2, '0');
      let paymentDate = new Date(`2026-${monthStr}-04T11:30:00Z`);
      let paymentMethod = 'UPI';
      let txId = `UPI${m.idx}902847291${student.studentId.slice(-3)}`;

      if (m.name === 'November 2026') {
        status = s.feeStatus;
        if (status === 'PENDING') {
          amountPaid = 0;
          paymentDate = null;
          paymentMethod = null;
          txId = null;
        } else if (status === 'OVERDUE') {
          amountPaid = 0;
          paymentDate = null;
          paymentMethod = null;
          txId = null;
        } else if (status === 'PARTIALLY_PAID') {
          amountPaid = 3000;
          paymentDate = new Date('2026-11-02T15:20:00Z');
          paymentMethod = 'UPI';
        }
      }

      // If student is Arjun Reddy and overdue, October was also overdue
      if (s.studentId === 'ABH-2026-004' && m.name === 'October 2026') {
        status = 'OVERDUE';
        amountPaid = 0;
        paymentDate = null;
        paymentMethod = null;
        txId = null;
      }

      const payment = await prisma.payment.create({
        data: {
          studentId: student.id,
          month: m.name,
          monthIndex: m.idx,
          year: 2026,
          amount: s.monthlyFee,
          amountPaid: amountPaid,
          dueDate: m.due,
          paymentDate: paymentDate,
          status: status,
          paymentMethod: paymentMethod,
          transactionId: txId,
          remarks: status === 'PAID' ? 'Fee received on time' : status === 'PARTIALLY_PAID' ? 'Partial balance of ₹2,000 pending' : 'Pending payment',
        },
      });

      // If paid by UPI, generate a receipt
      if (status === 'PAID' && paymentDate) {
        await prisma.receipt.create({
          data: {
            paymentId: payment.id,
            studentId: student.id,
            month: m.name,
            amount: s.monthlyFee,
            paymentDate: paymentDate,
            paymentMethod: paymentMethod,
            transactionId: txId,
            fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=400',
            fileName: `Receipt_${m.name.replace(' ', '_')}_${s.studentId}.pdf`,
            fileSize: 142850,
            fileType: 'application/pdf',
            status: 'APPROVED',
            adminNotes: 'Verified against bank settlement report',
          },
        });
      }
    }

    createdStudents.push(student);
  }

  console.log('Creating Complaints...');
  await prisma.complaint.createMany({
    data: [
      {
        studentId: createdStudents[0].id,
        studentName: createdStudents[0].fullName,
        roomNumber: '101',
        title: 'Ceiling fan making vibrating sound at speed 4',
        description: 'The ceiling fan in Room 101 makes high rattling noise at high speeds, disturbing nighttime sleep.',
        category: 'FAN',
        priority: 'MEDIUM',
        status: 'IN_PROGRESS',
        resolutionNotes: 'Electrician called for tomorrow morning 11 AM.',
        createdAt: new Date('2026-09-29T10:15:00Z'),
      },
      {
        studentId: createdStudents[3].id,
        studentName: createdStudents[3].fullName,
        roomNumber: '102',
        title: 'Wi-Fi connectivity drop near study desk',
        description: 'Wi-Fi signal drops completely at the second study table corner. Router signal seems obstructed.',
        category: 'WIFI',
        priority: 'LOW',
        status: 'RESOLVED',
        resolutionNotes: 'Access point rebooted and range extender installed on 1st floor corridor.',
        resolvedAt: new Date('2026-09-30T16:00:00Z'),
        createdAt: new Date('2026-09-28T09:00:00Z'),
      },
      {
        studentId: createdStudents[7].id,
        studentName: createdStudents[7].fullName,
        roomNumber: '103',
        title: 'Washroom tap slow drip and handle loose',
        description: 'Attached washroom basin tap is dripping constantly, causing water wastage and noise.',
        category: 'BATHROOM',
        priority: 'HIGH',
        status: 'OPEN',
        createdAt: new Date('2026-10-01T08:30:00Z'),
      },
      {
        studentId: createdStudents[10].id,
        studentName: createdStudents[10].fullName,
        roomNumber: '201',
        title: 'Tube light flickering in Room 201',
        description: 'The main tube light turns off and on intermittently when other switches are pressed.',
        category: 'LIGHT',
        priority: 'LOW',
        status: 'OPEN',
        createdAt: new Date('2026-10-01T14:20:00Z'),
      },
    ],
  });

  console.log('Creating Announcements...');
  await prisma.announcement.createMany({
    data: [
      {
        title: 'Monthly Fee Due Reminder - October 2026',
        content: 'Dear Residents, this is a reminder that hostel monthly fees for October 2026 are due by 5th October 2026. Please submit receipt via portal or pay at office to avoid ₹100/day late fee.',
        category: 'FEE',
        priority: 'IMPORTANT',
        isActive: true,
        postedBy: 'Abhishek Sharma (Admin)',
        createdAt: new Date('2026-10-01T09:00:00Z'),
      },
      {
        title: 'High-Speed Wi-Fi Maintenance & Router Upgrade',
        content: 'Hostel internet broadband will undergo scheduled maintenance and bandwidth upgrade on Saturday midnight (2:00 AM - 4:30 AM). Minimal disruption expected.',
        category: 'MAINTENANCE',
        priority: 'NORMAL',
        isActive: true,
        postedBy: 'Chief Warden',
        createdAt: new Date('2026-09-30T15:00:00Z'),
      },
      {
        title: 'Strict Gate Timing Adherence Notice',
        content: 'All residents are once again reminded that the main gate closes strictly at 10:00 PM. Any resident arriving after 10:00 PM without prior signed warden slip will face disciplinary action.',
        category: 'RULE',
        priority: 'URGENT',
        isActive: true,
        postedBy: 'Chief Warden',
        createdAt: new Date('2026-09-28T18:00:00Z'),
      },
      {
        title: 'Upcoming Festival Special Dinner & Celebration',
        content: 'Special festival dinner with Sweets, Paneer Tikka, and Biryani will be served on 24th October in the dining hall from 8:00 PM onwards.',
        category: 'EVENT',
        priority: 'NORMAL',
        isActive: true,
        postedBy: 'Mess Committee',
        createdAt: new Date('2026-09-25T11:00:00Z'),
      },
    ],
  });

  console.log('Creating Visitors...');
  await prisma.visitor.createMany({
    data: [
      {
        visitorName: 'S. K. Kumar',
        phone: '+91 94112 34567',
        studentId: createdStudents[0].id,
        studentName: 'Ravi Kumar',
        roomNumber: '101',
        visitDate: new Date('2026-10-01'),
        entryTime: '04:30 PM',
        exitTime: '05:45 PM',
        purpose: 'Meeting son and delivering winter clothes',
        idProofType: 'Aadhaar Card',
      },
      {
        visitorName: 'M. Teja',
        phone: '+91 94223 45678',
        studentId: createdStudents[1].id,
        studentName: 'Sai Teja',
        roomNumber: '101',
        visitDate: new Date('2026-10-01'),
        entryTime: '05:15 PM',
        exitTime: null,
        purpose: 'Handing over college project supplies',
        idProofType: 'Driving License',
      },
      {
        visitorName: 'Ramesh Reddy',
        phone: '+91 94445 67890',
        studentId: createdStudents[3].id,
        studentName: 'Arjun Reddy',
        roomNumber: '102',
        visitDate: new Date('2026-09-30'),
        entryTime: '02:00 PM',
        exitTime: '03:30 PM',
        purpose: 'Family visit',
        idProofType: 'Voter ID',
      },
    ],
  });

  console.log('Creating Expenses...');
  await prisma.expense.createMany({
    data: [
      {
        title: 'State Electricity Bill - Sept 2026',
        category: 'ELECTRICITY',
        amount: 28450,
        date: new Date('2026-09-28'),
        description: 'Main commercial meter bill payment (Paid online)',
        recordedBy: 'Abhishek Sharma',
      },
      {
        title: 'Weekly Vegetable & Milk Supply (Mess)',
        category: 'FOOD',
        amount: 14200,
        date: new Date('2026-09-29'),
        description: 'Fresh vegetables, milk crates, and curd from Mandi',
        recordedBy: 'Ramesh Verma',
      },
      {
        title: 'Airtel Commercial Fiber 300 Mbps Internet',
        category: 'INTERNET',
        amount: 4500,
        date: new Date('2026-09-25'),
        description: 'Monthly static IP leased line connection',
        recordedBy: 'Abhishek Sharma',
      },
      {
        title: 'Commercial RO Water Purifier Servicing',
        category: 'WATER',
        amount: 3200,
        date: new Date('2026-09-24'),
        description: 'Filter cartridge and membrane replacement for 250 LPH plant',
        recordedBy: 'Ramesh Verma',
      },
      {
        title: 'Hostel Cleaning & Phenyl Supplies',
        category: 'CLEANING',
        amount: 2800,
        date: new Date('2026-09-22'),
        description: 'Brooms, mops, floor cleaner, and detergent for washrooms',
        recordedBy: 'Ramesh Verma',
      },
      {
        title: 'Plumber & Electrician Maintenance Labour',
        category: 'MAINTENANCE',
        amount: 3500,
        date: new Date('2026-09-20'),
        description: '2nd floor geyser repair and corridor light replacement',
        recordedBy: 'Ramesh Verma',
      },
    ],
  });

  console.log('Creating Weekly Mess Menu...');
  const mealSchedule = [
    {
      dayOfWeek: 'Monday',
      breakfast: 'Soft Idli, Medu Vada, Peanut & Coconut Chutney, Hot Sambar, Tea / Milk',
      lunch: 'Steamed Rice, Tomato Pappu (Dal), Bendakaya Fry, Sambar, Rasam, Fresh Curd',
      snacks: 'Crispy Punugulu with Ginger Chutney, Hot Masala Tea',
      dinner: 'Chapati, Steamed Rice, Aloo Kurma, Sambar, Buttermilk',
    },
    {
      dayOfWeek: 'Tuesday',
      breakfast: 'Pesarattu (Green Moong Dosa) with Ginger Chutney, Upma, Tea / Coffee',
      lunch: 'Steamed Rice, Palakura Pappu, Dondakaya Fry, Sambar, Pickle, Curd',
      snacks: 'Onion Pakoda, Evening Filter Tea',
      dinner: 'Phulka Chapati, Rice, Egg Curry / Paneer Masala, Rasam, Curd',
    },
    {
      dayOfWeek: 'Wednesday',
      breakfast: 'Masala Dosa / Plain Dosa, Coconut Chutney, Allam Chutney, Tea / Milk',
      lunch: 'Steamed Rice, Gongura Pappu, Chicken Curry / Veg Kurma, Sambar, Curd',
      snacks: 'Mirchi Bajji with Onion Topping, Ginger Tea',
      dinner: 'Chapati, Steamed Rice, Gutti Vankaya Curry, Dal Tadka, Buttermilk',
    },
    {
      dayOfWeek: 'Thursday',
      breakfast: 'Puri with Aloo Bhaji, Chutney, Tea / Coffee',
      lunch: 'Steamed Rice, Dosakaya Pappu, Cabbage Fry, Sambar, Papad, Curd',
      snacks: 'Samosa with Tamarind Chutney, Masala Chai',
      dinner: 'Chapati, Veg Fried Rice / Steamed Rice, Mixed Veg Curry, Dal, Curd',
    },
    {
      dayOfWeek: 'Friday',
      breakfast: 'Mysore Bonda, Idli, Peanut Chutney, Sambar, Tea / Milk',
      lunch: 'Steamed Rice, Mudda Pappu with Avakaya, Beerakaya Curry, Rasam, Curd',
      snacks: 'Boiled Sweet Corn / Biscuits, Hot Tea',
      dinner: 'Chapati, Steamed Rice, Boiled Egg Masala / Kadhai Paneer, Sambar, Curd',
    },
    {
      dayOfWeek: 'Saturday',
      breakfast: 'Rava Upma, Vada, Coconut Chutney, Sambar, Tea / Coffee',
      lunch: 'Steamed Rice, Spinach Dal, Potato Fry, Tomato Rasam, Fryums, Curd',
      snacks: 'Bhel Puri / Onion Samosa, Cutting Chai',
      dinner: 'Chapati, Bagara Rice, Chana Masala, Dal Fry, Curd',
    },
    {
      dayOfWeek: 'Sunday',
      breakfast: 'Special Onion Uthappam / Masala Dosa, Peanut Chutney, Sambar, Coffee',
      lunch: 'Hyderabadi Chicken Dum Biryani / Paneer Biryani, Mirchi Ka Salan, Raita, Sweet',
      snacks: 'Bread Bajji / Veg Puff, Masala Tea',
      dinner: 'Light Jeera Rice / Chapati, Dal Tadka, Rasam, Curd',
      isSpecialDay: true,
      notes: 'Sunday Special: Hyderabadi Biryani & Paneer Feast',
    },
  ];

  for (const m of mealSchedule) {
    await prisma.mealMenu.create({
      data: m,
    });
  }

  console.log('Creating Hostel Notices...');
  await prisma.hostelNotice.createMany({
    data: [
      {
        title: 'Monthly Fee Due Reminder - November 2026',
        description: 'Dear Residents, hostel monthly fees for November 2026 are due by 5th November. Please transfer via the UPI details shown in your Fees tab and upload your transaction screenshot for instant verification.',
        category: 'FEE_REMINDER',
        priority: 'IMPORTANT',
        isActive: true,
        createdBy: 'Mahesh (Chief Warden)',
        publishedAt: new Date('2026-11-01T09:00:00Z'),
      },
      {
        title: 'Strict 10:00 PM Gate Curfew Adherence',
        description: 'All residents are reminded that the main hostel gate closes strictly at 10:00 PM. Residents arriving late without prior signed warden permission will face disciplinary review.',
        category: 'RULES',
        priority: 'URGENT',
        isActive: true,
        createdBy: 'Chief Warden',
        publishedAt: new Date('2026-11-10T18:00:00Z'),
      },
      {
        title: 'High-Speed Fiber Wi-Fi Mesh Upgrade',
        description: 'Corridor access points on Floors 1, 2, and 3 have been upgraded to Wi-Fi 6. Reconnect to Abhishek_Hostel_5G if you experience cached DNS issues.',
        category: 'MAINTENANCE',
        priority: 'NORMAL',
        isActive: true,
        createdBy: 'IT Support',
        publishedAt: new Date('2026-11-18T14:00:00Z'),
      },
      {
        title: 'Weekend Special Feast Menu & Winter Hot Water Schedule',
        description: 'Solar & backup geysers are operational from 5:30 AM to 9:30 AM and 6:00 PM to 9:00 PM daily. Special Sunday lunch will be served at 12:30 PM sharp.',
        category: 'MESS',
        priority: 'NORMAL',
        isActive: true,
        createdBy: 'Mess Committee',
        publishedAt: new Date('2026-11-24T11:00:00Z'),
      },
    ],
  });

  console.log('Creating Notifications...');
  await prisma.notification.createMany({
    data: [
      {
        title: 'Fee Payment Pending',
        message: '5 students have pending or overdue fee payments for November 2026.',
        type: 'FEE_DUE',
        isRead: false,
        link: '/fees',
        createdAt: new Date('2026-11-28T09:00:00Z'),
      },
      {
        title: 'New Complaint Logged',
        message: 'Student Pranav Joshi reported bathroom tap leakage in Room 103.',
        type: 'COMPLAINT_CREATED',
        isRead: false,
        link: '/complaints',
        createdAt: new Date('2026-11-27T08:30:00Z'),
      },
      {
        title: 'Payment Received via UPI',
        message: '₹5,000 payment received from Ravi Kumar (Room 101) for November 2026.',
        type: 'PAYMENT_RECEIVED',
        isRead: true,
        link: '/fees',
        createdAt: new Date('2026-11-26T07:15:00Z'),
      },
      {
        title: 'Bed Available in Room 101',
        message: 'Bed 3 in Room 101 is vacant and ready for new student admission.',
        type: 'BED_VACANCY',
        isRead: true,
        link: '/rooms',
        createdAt: new Date('2026-11-25T10:00:00Z'),
      },
    ],
  });

  await syncRelationalBackfill().catch((err) => console.warn('Backfill warning:', err.message));
  console.log('Database seeding successfully finished!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
