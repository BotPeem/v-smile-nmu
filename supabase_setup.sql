-- ============================================================================
-- NMU-Smile (ศูนย์ศุภระ ม.นวมินทราธิราช) — Supabase Database Schema & PDPA RLS
-- ปลอดภัยต่อข้อมูลเดิม 100%: คัดลอกคำสั่งทั้งหมดนี้ไปวางใน SQL Editor บน Supabase แล้วกด Run ได้เลยครับ
-- ============================================================================

-- 1. สร้างตารางนัดหมายหลัก (ถ้ายังไม่มี)
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ref_code TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'onsite' CHECK (channel IN ('onsite', 'online')),
  appointment_date TEXT NOT NULL,
  appointment_date_iso TEXT,
  time_slot TEXT NOT NULL,
  nickname TEXT NOT NULL,
  contact TEXT NOT NULL,
  affiliation TEXT DEFAULT '',
  year_level TEXT DEFAULT '',
  preferred_language TEXT DEFAULT 'th',
  note TEXT DEFAULT '',
  is_high_risk BOOLEAN DEFAULT FALSE,
  line_user_id TEXT,
  is_reminded BOOLEAN NOT NULL DEFAULT FALSE,
  is_evaluated BOOLEAN NOT NULL DEFAULT FALSE,
  next_booking_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.1 ขยายคอลัมน์เพิ่มเติมสำหรับฐานข้อมูลที่มีตาราง appointments อยู่แล้ว (ไม่กระทบข้อมูลเดิม)
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS appointment_date_iso TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS affiliation TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS year_level TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'th';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS line_user_id TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_reminded BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_evaluated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS next_booking_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL;

-- 1.2 รองรับสถานะ 'rescheduled' เพิ่มเติมจาก pending / confirmed / completed / cancelled
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rescheduled'));

-- ดัชนีเพื่อค้นหาคิวแจ้งเตือน 08:30 น. และค้นหาคิวตาม LINE User ID ได้รวดเร็ว
CREATE INDEX IF NOT EXISTS idx_appointments_reminder
  ON public.appointments (appointment_date_iso, status, is_reminded);
CREATE INDEX IF NOT EXISTS idx_appointments_line_user
  ON public.appointments (line_user_id);

-- 2. เปิดใช้งาน Row Level Security (RLS) บนตาราง appointments
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- 2.1 แก้บั๊กการจอง: อนุญาตทั้งผู้ใช้ทั่วไป (anon) และเจ้าหน้าที่ที่ล็อกอินอยู่ (authenticated) ส่งคำขอนัดหมายได้
DROP POLICY IF EXISTS "Allow anonymous insert appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public and staff insert appointments" ON public.appointments;
CREATE POLICY "Allow public and staff insert appointments"
  ON public.appointments
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- 2.2 อนุญาตให้เจ้าหน้าที่ศูนย์ศุภระที่ล็อกอินแล้วเท่านั้น (authenticated) อ่าน/อัปเดต/ลบคิวได้
DROP POLICY IF EXISTS "Allow staff read appointments" ON public.appointments;
CREATE POLICY "Allow staff read appointments"
  ON public.appointments
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow staff update appointments" ON public.appointments;
CREATE POLICY "Allow staff update appointments"
  ON public.appointments
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow staff delete appointments" ON public.appointments;
CREATE POLICY "Allow staff delete appointments"
  ON public.appointments
  FOR DELETE
  TO authenticated
  USING (true);

-- 3. ตารางบันทึกการตรวจ (ความลับเฉพาะเจ้าหน้าที่ PDPA 100% — ไม่ส่งเข้าแชท LINE)
CREATE TABLE IF NOT EXISTS public.visit_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  staff_email TEXT DEFAULT '',
  note_detail TEXT NOT NULL DEFAULT '',
  next_appointment_summary TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visit_notes_appointment
  ON public.visit_notes (appointment_id);

ALTER TABLE public.visit_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff full access visit_notes" ON public.visit_notes;
CREATE POLICY "Allow staff full access visit_notes"
  ON public.visit_notes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. ตารางผลประเมินความพึงพอใจ 5 ระดับจากแชท LINE (Unique ต่อ 1 นัดหมาย ป้องกันการกดซ้ำ)
CREATE TABLE IF NOT EXISTS public.evaluations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
  line_user_id TEXT,
  score SMALLINT NOT NULL CHECK (score >= 1 AND score <= 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluations_appointment
  ON public.evaluations (appointment_id);

ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff read evaluations" ON public.evaluations;
CREATE POLICY "Allow staff read evaluations"
  ON public.evaluations
  FOR SELECT
  TO authenticated
  USING (true);

-- 5. ฟังก์ชันเช็กช่วงเวลาที่ถูกจองแล้ว (คืนค่าเฉพาะ time_slot ไม่เปิดเผยข้อมูลส่วนตัว PDPA 100%)
CREATE OR REPLACE FUNCTION public.get_booked_slots(target_date TEXT, target_channel TEXT DEFAULT 'onsite')
RETURNS TABLE (time_slot TEXT)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT a.time_slot
  FROM public.appointments a
  WHERE (a.appointment_date = target_date OR a.appointment_date_iso = target_date)
    AND a.channel = target_channel
    AND a.status IN ('pending', 'confirmed');
$$;

GRANT EXECUTE ON FUNCTION public.get_booked_slots(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_booked_slots(TEXT, TEXT) TO authenticated;
