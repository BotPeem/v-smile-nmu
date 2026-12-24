export type UserRoleType = 'student' | 'staff';
export type AffiliationCategory = 'faculty' | 'short_course';

export interface AffiliationOptionRecord {
  id: string;
  name: string;
  user_role: UserRoleType;
  category: AffiliationCategory;
  requires_year_level: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export const CLINIC_NAME = 'ศูนย์ศุภร';
export const CLINIC_LOCATION =
  'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';
export const CLINIC_LOCATION_SHORT = 'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ';
export const CLINIC_MAPS_URL = 'https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA';

export const CLINIC_HOTLINES = [
  { label: 'Hot line ศูนย์ศุภร (1)', display: '063-946-7477', tel: '0639467477' },
  { label: 'Hot line ศูนย์ศุภร (2)', display: '063-946-7988', tel: '0639467988' },
] as const;

export const CLINIC_SERVICE_DAYS_LABEL = 'จันทร์ / อังคาร / พุธ เท่านั้น';
export const CLINIC_SERVICE_HOURS_LABEL = '09.00 - 12.00 น. และ 13.00 - 15.00 น.';

/** Allowed JavaScript getDay() values: 1 = Monday, 2 = Tuesday, 3 = Wednesday */
export const ALLOWED_SERVICE_WEEKDAYS = [1, 2, 3] as const;

export function isServiceDayDate(date: Date): boolean {
  const dow = date.getDay();
  return dow === 1 || dow === 2 || dow === 3;
}

export function isServiceDayIso(isoDate: string): boolean {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return false;
  return isServiceDayDate(new Date(parts[0], parts[1] - 1, parts[2]));
}

export const MORNING_SLOTS = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
] as const;

export const AFTERNOON_SLOTS = [
  '13:00 - 14:00',
  '14:00 - 15:00',
] as const;

export const ALL_SERVICE_SLOTS: string[] = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];

export const DAILY_SLOT_CAPACITY = ALL_SERVICE_SLOTS.length; // 5 slots / service day

export const YEAR_LEVELS = ['ปี 1', 'ปี 2', 'ปี 3', 'ปี 4', 'ปี 5', 'ปี 6'] as const;

/**
 * Default seed list used both as offline fallback and to match `public.affiliation_options` in Supabase.
 * Short-course training programs are counted under `student` and default to `is_active: false`
 * until staff toggles them visible in Admin Dashboard.
 */
export const DEFAULT_AFFILIATION_OPTIONS: AffiliationOptionRecord[] = [
  // นักศึกษา — คณะประจำ (4 คณะ, แสดงชั้นปี 1–6)
  {
    id: 'default-stu-1',
    name: 'คณะแพทยศาสตร์วชิรพยาบาล',
    user_role: 'student',
    category: 'faculty',
    requires_year_level: true,
    is_active: true,
    sort_order: 10,
  },
  {
    id: 'default-stu-2',
    name: 'คณะพยาบาลศาสตร์เกื้อการุณย์',
    user_role: 'student',
    category: 'faculty',
    requires_year_level: true,
    is_active: true,
    sort_order: 20,
  },
  {
    id: 'default-stu-3',
    name: 'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
    user_role: 'student',
    category: 'faculty',
    requires_year_level: true,
    is_active: true,
    sort_order: 30,
  },
  {
    id: 'default-stu-4',
    name: 'สถาบันพัฒนามหานคร',
    user_role: 'student',
    category: 'faculty',
    requires_year_level: true,
    is_active: true,
    sort_order: 40,
  },
  // นักศึกษา — โครงการอบรมระยะสั้น (Admin สามารถเปิด/ปิดการแสดงผล เพิ่ม หรือลบได้)
  {
    id: 'default-stu-sc-1',
    name: 'อบรมระยะสั้น-ผู้ช่วยพยาบาล',
    user_role: 'student',
    category: 'short_course',
    requires_year_level: false,
    is_active: false,
    sort_order: 50,
  },
  {
    id: 'default-stu-sc-2',
    name: 'อบรมระยะสั้น-ผู้ช่วยทันตกรรม',
    user_role: 'student',
    category: 'short_course',
    requires_year_level: false,
    is_active: false,
    sort_order: 60,
  },
  // บุคลากร — คณะ/หน่วยงาน (5 หน่วยงาน, ไม่ต้องเลือกชั้นปี)
  {
    id: 'default-stf-1',
    name: 'คณะแพทยศาสตร์วชิรพยาบาล',
    user_role: 'staff',
    category: 'faculty',
    requires_year_level: false,
    is_active: true,
    sort_order: 110,
  },
  {
    id: 'default-stf-2',
    name: 'คณะพยาบาลศาสตร์เกื้อการุณย์',
    user_role: 'staff',
    category: 'faculty',
    requires_year_level: false,
    is_active: true,
    sort_order: 120,
  },
  {
    id: 'default-stf-3',
    name: 'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
    user_role: 'staff',
    category: 'faculty',
    requires_year_level: false,
    is_active: true,
    sort_order: 130,
  },
  {
    id: 'default-stf-4',
    name: 'สถาบันพัฒนามหานคร',
    user_role: 'staff',
    category: 'faculty',
    requires_year_level: false,
    is_active: true,
    sort_order: 140,
  },
  {
    id: 'default-stf-5',
    name: 'สำนักงานอธิการบดี',
    user_role: 'staff',
    category: 'faculty',
    requires_year_level: false,
    is_active: true,
    sort_order: 150,
  },
];
