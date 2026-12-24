-- ============================================================================
-- NMU-Smile (ศูนย์ศุภร มหาวิทยาลัยนวมินทราธิราช) — Supabase Schema, Realtime & PDPA RLS
-- ปลอดภัยต่อข้อมูลเดิม 100%: คัดลอกทั้งหมดไปวางใน Supabase -> SQL Editor -> กด Run ได้เลยครับ
-- ============================================================================

-- 1. ตารางนัดหมายหลัก (appointments)
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ref_code TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'onsite' CHECK (channel IN ('onsite', 'online')),
  appointment_date TEXT NOT NULL,
  appointment_date_iso TEXT,
  time_slot TEXT NOT NULL,
  nickname TEXT NOT NULL,
  contact TEXT NOT NULL,
  user_role TEXT NOT NULL DEFAULT 'student' CHECK (user_role IN ('student', 'staff')),
  affiliation TEXT DEFAULT '',
  year_level TEXT DEFAULT '',
  preferred_language TEXT DEFAULT 'th',
  note TEXT DEFAULT '',
  is_high_risk BOOLEAN DEFAULT FALSE,
  line_user_id TEXT,
  is_reminded BOOLEAN NOT NULL DEFAULT FALSE,
  is_evaluated BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_via TEXT,
  confirmed_at TIMESTAMPTZ,
  cancelled_via TEXT,
  cancelled_at TIMESTAMPTZ,
  next_booking_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.1 เพิ่มคอลัมน์ใหม่แบบปลอดภัยต่อข้อมูลเดิม
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS appointment_date_iso TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS user_role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS affiliation TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS year_level TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'th';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS line_user_id TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_reminded BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_evaluated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS confirmed_via TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_via TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS next_booking_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL;

-- 1.2 ตรวจสอบ constraint สถานะและบทบาท
ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rescheduled'));

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_user_role_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_user_role_check
  CHECK (user_role IN ('student', 'staff'));

CREATE INDEX IF NOT EXISTS idx_appointments_reminder
  ON public.appointments (appointment_date_iso, status, is_reminded);
CREATE INDEX IF NOT EXISTS idx_appointments_line_user
  ON public.appointments (line_user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_analytics
  ON public.appointments (created_at, user_role, status);

-- 2. เปิดใช้งาน RLS บนตาราง appointments
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous insert appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public and staff insert appointments" ON public.appointments;
CREATE POLICY "Allow public and staff insert appointments"
  ON public.appointments
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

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

-- 3. ตารางตัวเลือกสังกัด / คณะ / หลักสูตรอบรมระยะสั้น (Admin เพิ่ม/ลบ/เปิด-ปิดการแสดงผลได้เอง)
CREATE TABLE IF NOT EXISTS public.affiliation_options (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  user_role TEXT NOT NULL CHECK (user_role IN ('student', 'staff')),
  category TEXT NOT NULL DEFAULT 'faculty' CHECK (category IN ('faculty', 'short_course')),
  requires_year_level BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (name, user_role)
);

ALTER TABLE public.affiliation_options ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read active affiliation_options" ON public.affiliation_options;
CREATE POLICY "Allow public read active affiliation_options"
  ON public.affiliation_options
  FOR SELECT
  TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "Allow staff full access affiliation_options" ON public.affiliation_options;
CREATE POLICY "Allow staff full access affiliation_options"
  ON public.affiliation_options
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- เติมข้อมูลคณะ / หน่วยงาน / หลักสูตรอบรมระยะสั้นตั้งต้น (ไม่ทับรายการที่แก้ไขไว้แล้ว)
INSERT INTO public.affiliation_options (name, user_role, category, requires_year_level, is_active, sort_order)
VALUES
  -- นักศึกษา (คณะประจำ)
  ('คณะแพทยศาสตร์วชิรพยาบาล', 'student', 'faculty', true, true, 10),
  ('คณะพยาบาลศาสตร์เกื้อการุณย์', 'student', 'faculty', true, true, 20),
  ('คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ', 'student', 'faculty', true, true, 30),
  ('สถาบันพัฒนามหานคร', 'student', 'faculty', true, true, 40),
  -- นักศึกษา (หลักสูตรอบรมระยะสั้น — Admin สามารถกดเปิด/ปิดแสดงผลได้เอง)
  ('อบรมระยะสั้น-ผู้ช่วยพยาบาล', 'student', 'short_course', false, false, 50),
  ('อบรมระยะสั้น-ผู้ช่วยทันตกรรม', 'student', 'short_course', false, false, 60),
  -- บุคลากร
  ('คณะแพทยศาสตร์วชิรพยาบาล', 'staff', 'faculty', false, true, 10),
  ('คณะพยาบาลศาสตร์เกื้อการุณย์', 'staff', 'faculty', false, true, 20),
  ('คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ', 'staff', 'faculty', false, true, 30),
  ('สถาบันพัฒนามหานคร', 'staff', 'faculty', false, true, 40),
  ('สำนักงานอธิการบดี', 'staff', 'faculty', false, true, 50)
ON CONFLICT (name, user_role) DO NOTHING;

-- 4. ตารางบันทึกการตรวจ (ความลับเฉพาะเจ้าหน้าที่ PDPA 100% — ไม่ส่งเข้าแชท LINE)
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

-- 5. ตารางผลประเมินความพึงพอใจ 5 ระดับจากแชท LINE (Unique ต่อ 1 นัดหมาย ป้องกันการกดซ้ำ)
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

-- 6. ฟังก์ชันเช็กช่วงเวลาที่ถูกจองแล้ว (คืนค่าเฉพาะ time_slot ไม่เปิดเผยข้อมูลส่วนตัว PDPA 100%)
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

-- 7. เปิด Supabase Realtime เพื่อให้หน้า Admin ซิงค์สถานะทันทีเมื่อผู้ใช้กดยืนยัน/ยกเลิก/รีวิวใน LINE
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'appointments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'evaluations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.evaluations;
  END IF;
END $$;
