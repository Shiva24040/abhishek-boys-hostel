export const HOSTEL_INFO = {
  name: 'Abhishek Boys Hostel',
  tagline: 'Your Home Away From Home',
  address:
    'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road, Hyderabad – 500097 (5 mins from TRR College of Technology & close to Badangpet)',
  shortAddress: 'Opp. Iyengar Bakery, Meerpet X Road, Hyderabad – 500097',
  landmark: 'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road',
  proximity: [
    '5 mins from TRR College of Technology',
    'Close to Badangpet',
    'Meerpet Chowrasta / X Road',
  ],
  phone: '+91 76589 18627',
  telPhone: '+917658918627',
  whatsappNumber: '917658918627',
  upiId: 'aice1@ibl',
  upiPhone: '7658918627',
  upiPayeeName: 'HOLKUNDE MAHESH',
  email: 'maheshholkunde@gmail.com',
  adminEmail: 'maheshholkunde@gmail.com',
  logoUrl: '/images/hostel-logo.jpg',
  buildingImageUrl: '/images/hostel-building.webp',
  phonePeQrUrl: '/images/phonepe-qr.jpg',
  mapEmbedUrl:
    'https://www.google.com/maps?q=Meerpet+Chowrasta,+Hyderabad,+Telangana+500097&output=embed',
  mapDirectUrl:
    'https://www.google.com/maps/search/?api=1&query=Opposite+Iyengar+Bakery+Meerpet+Chowrasta+Hyderabad+500097',
} as const;

export interface SharingOption {
  id: '1-sharing' | '2-sharing' | '3-sharing';
  title: string;
  bedsPerRoom: number;
  monthlyRent: number;
  totalBeds: number;
  availableBeds: number;
  status: 'AVAILABLE' | 'FULL';
  badge: string;
  description: string;
  facilities: string[];
}

export const DEFAULT_SHARING_OPTIONS: SharingOption[] = [
  {
    id: '1-sharing',
    title: '1-Sharing',
    bedsPerRoom: 1,
    monthlyRent: 8500,
    totalBeds: 3,
    availableBeds: 1,
    status: 'AVAILABLE',
    badge: 'Private Room',
    description: 'Dedicated single-occupancy room ideal for final-year students & quiet study.',
    facilities: [
      'Single Cot & Comfortable Mattress',
      'Personal Cupboard / Locker',
      'Dedicated Study Table & Chair',
      'Attached Clean Washroom & Geyser',
      'High-Speed Wi-Fi & 3-Time Telugu Mess',
    ],
  },
  {
    id: '2-sharing',
    title: '2-Sharing',
    bedsPerRoom: 2,
    monthlyRent: 6500,
    totalBeds: 10,
    availableBeds: 3,
    status: 'AVAILABLE',
    badge: 'Most Popular',
    description: 'Spacious twin-sharing rooms with balanced privacy, comfort, and study space.',
    facilities: [
      'Individual Cot & Mattress',
      'Personal Cupboard / Locker',
      'Study Table & Ergonomic Seating',
      'Attached / Clean Washroom',
      'High-Speed Wi-Fi & Homely Telugu Food',
    ],
  },
  {
    id: '3-sharing',
    title: '3-Sharing',
    bedsPerRoom: 3,
    monthlyRent: 5500,
    totalBeds: 15,
    availableBeds: 5,
    status: 'AVAILABLE',
    badge: 'Best Value',
    description: 'Budget-friendly ventilated 3-sharing rooms steps away from TRR College.',
    facilities: [
      'Individual Cot & Mattress',
      'Personal Cupboard / Locker',
      'Shared & Personal Study Space',
      'Clean Attached Washroom',
      'Wi-Fi, Laundry & Homely Telugu Food',
    ],
  },
];

export interface WeeklyMenuDay {
  id?: string;
  dayOfWeek: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
  isSpecialDay?: boolean;
  notes?: string | null;
}

export const DEFAULT_WEEKLY_MENU: WeeklyMenuDay[] = [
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

export const HOSTEL_AMENITIES = [
  {
    key: 'wifi',
    title: 'High-Speed Wi-Fi',
    description: 'Reliable fiber broadband across all floors for online classes, coding & projects.',
  },
  {
    key: 'power',
    title: '24/7 Power Backup',
    description: 'Uninterrupted inverter & generator backup so fans, lights, and laptops stay on.',
  },
  {
    key: 'cctv',
    title: 'CCTV Surveillance',
    description: '24/7 HD CCTV monitoring across entry gates, corridors, and parking areas.',
  },
  {
    key: 'ro-water',
    title: 'Purified RO Drinking Water',
    description: 'Dedicated chilled & normal RO water dispensers cleaned and serviced regularly.',
  },
  {
    key: 'geyser',
    title: 'Hot Water (Geyser)',
    description: '24/7 hot water geyser facility in washrooms for early morning college routines.',
  },
  {
    key: 'laundry',
    title: 'Washing Machine',
    description: 'Fully automatic washing machine access for hassle-free weekly student laundry.',
  },
  {
    key: 'housekeeping',
    title: 'Daily Housekeeping',
    description: 'Daily room sweeping, washroom sanitization, and spotless common corridors.',
  },
  {
    key: 'food',
    title: 'Homely Telugu Food',
    description: 'Freshly cooked Breakfast, Lunch, Evening Snacks & Dinner with authentic Telugu taste.',
  },
] as const;

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${HOSTEL_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildUpiQrUrl(
  upiId: string = HOSTEL_INFO.upiId,
  payeeName: string = HOSTEL_INFO.name,
  amount?: number
): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    cu: 'INR',
  });
  if (amount && amount > 0) {
    params.set('am', String(amount));
  }
  return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
    `upi://pay?${params.toString()}`
  )}`;
}
