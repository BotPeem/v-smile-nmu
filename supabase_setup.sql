-- ============================================================================
-- NMU-Smile (ศูนย์ศุภร มหาวิทยาลัยนวมินทราธิราช) — Full Supabase Schema
-- ครอบคลุม: นัดหมาย, โควต้า, วันหยุดนักขัตฤกษ์, สังกัด/อบรม, รีวิว, ข้อเสนอแนะลับ,
-- สถิติคัดกรองสุขภาพจิต, แคมเปญ QR Code + Conversion Tracking และความจำแชท AI น้องฟุกุ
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
  visit_history TEXT DEFAULT '',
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

ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS appointment_date_iso TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS user_role TEXT NOT NULL DEFAULT 'student';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS affiliation TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS year_level TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'th';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS visit_history TEXT DEFAULT '';
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS line_user_id TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_reminded BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS is_evaluated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS confirmed_via TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_via TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS next_booking_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL;

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_status_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_status_check
  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rescheduled'));

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_user_role_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_user_role_check
  CHECK (user_role IN ('student', 'staff'));

ALTER TABLE public.appointments DROP CONSTRAINT IF EXISTS appointments_visit_history_check;
ALTER TABLE public.appointments
  ADD CONSTRAINT appointments_visit_history_check
  CHECK (visit_history IN ('', 'first_time', 'returning'));

CREATE INDEX IF NOT EXISTS idx_appointments_reminder
  ON public.appointments (appointment_date_iso, status, is_reminded);
CREATE INDEX IF NOT EXISTS idx_appointments_line_user
  ON public.appointments (line_user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_analytics
  ON public.appointments (created_at, user_role, status);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous insert appointments" ON public.appointments;
DROP POLICY IF EXISTS "Allow public and staff insert appointments" ON public.appointments;
CREATE POLICY "Allow public and staff insert appointments"
  ON public.appointments FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow staff read appointments" ON public.appointments;
CREATE POLICY "Allow staff read appointments"
  ON public.appointments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff update appointments" ON public.appointments;
CREATE POLICY "Allow staff update appointments"
  ON public.appointments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow staff delete appointments" ON public.appointments;
CREATE POLICY "Allow staff delete appointments"
  ON public.appointments FOR DELETE TO authenticated USING (true);

-- 2. ตารางตั้งค่าโควต้ามาตรฐานต่อชั่วโมง (Staff-Only — ซ่อนจาก User 100%)
CREATE TABLE IF NOT EXISTS public.booking_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_slot_capacity INTEGER NOT NULL DEFAULT 2 CHECK (default_slot_capacity >= 0 AND default_slot_capacity <= 30),
  updated_by TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.booking_settings (id, default_slot_capacity)
VALUES (1, 2)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.booking_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff full access booking_settings" ON public.booking_settings;
CREATE POLICY "Allow staff full access booking_settings"
  ON public.booking_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 3. ตารางปรับโควต้าเฉพาะวัน หรือเฉพาะชั่วโมง (Staff-Only)
CREATE TABLE IF NOT EXISTS public.slot_quota_overrides (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date_iso TEXT NOT NULL,
  time_slot TEXT NOT NULL DEFAULT '__ALL__',
  capacity INTEGER NOT NULL CHECK (capacity >= 0 AND capacity <= 30),
  note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (date_iso, time_slot)
);

CREATE INDEX IF NOT EXISTS idx_slot_quota_overrides_date
  ON public.slot_quota_overrides (date_iso);

ALTER TABLE public.slot_quota_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff full access slot_quota_overrides" ON public.slot_quota_overrides;
CREATE POLICY "Allow staff full access slot_quota_overrides"
  ON public.slot_quota_overrides FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 4. ตารางวันหยุดนักขัตฤกษ์ / วันปิดให้บริการ (Admin กดเลือกวันและระบุชื่อวันหยุดได้เอง)
CREATE TABLE IF NOT EXISTS public.closed_dates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date_iso TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL DEFAULT 'วันหยุดนักขัตฤกษ์',
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_closed_dates_iso
  ON public.closed_dates (date_iso);

ALTER TABLE public.closed_dates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read closed_dates" ON public.closed_dates;
CREATE POLICY "Allow public read closed_dates"
  ON public.closed_dates FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff manage closed_dates" ON public.closed_dates;
CREATE POLICY "Allow staff manage closed_dates"
  ON public.closed_dates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 5. ตารางตัวเลือกสังกัด / คณะ / หลักสูตรอบรมระยะสั้น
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
  ON public.affiliation_options FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS "Allow staff full access affiliation_options" ON public.affiliation_options;
CREATE POLICY "Allow staff full access affiliation_options"
  ON public.affiliation_options FOR ALL TO authenticated USING (true) WITH CHECK (true);

INSERT INTO public.affiliation_options (name, user_role, category, requires_year_level, is_active, sort_order)
VALUES
  ('คณะแพทยศาสตร์วชิรพยาบาล', 'student', 'faculty', true, true, 10),
  ('คณะพยาบาลศาสตร์เกื้อการุณย์', 'student', 'faculty', true, true, 20),
  ('คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ', 'student', 'faculty', true, true, 30),
  ('สถาบันพัฒนามหานคร', 'student', 'faculty', true, true, 40),
  ('อบรมระยะสั้น-ผู้ช่วยพยาบาล', 'student', 'short_course', false, false, 50),
  ('อบรมระยะสั้น-ผู้ช่วยทันตกรรม', 'student', 'short_course', false, false, 60),
  ('คณะแพทยศาสตร์วชิรพยาบาล', 'staff', 'faculty', false, true, 10),
  ('คณะพยาบาลศาสตร์เกื้อการุณย์', 'staff', 'faculty', false, true, 20),
  ('คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ', 'staff', 'faculty', false, true, 30),
  ('สถาบันพัฒนามหานคร', 'staff', 'faculty', false, true, 40),
  ('สำนักงานอธิการบดี', 'staff', 'faculty', false, true, 50)
ON CONFLICT (name, user_role) DO NOTHING;

-- 6. ตารางบันทึกการตรวจ (ความลับเฉพาะเจ้าหน้าที่ PDPA 100%)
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
  ON public.visit_notes FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 7. ตารางผลประเมินความพึงพอใจ 5 ระดับจากแชท LINE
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
  ON public.evaluations FOR SELECT TO authenticated USING (true);

-- 8. ตารางข้อเสนอแนะแบบไม่ระบุตัวตน 100% (เข้าได้จากการ์ดหลังรีวิวใน LINE เท่านั้น)
CREATE TABLE IF NOT EXISTS public.anonymous_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.anonymous_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff read delete anonymous_feedback" ON public.anonymous_feedback;
CREATE POLICY "Allow staff read delete anonymous_feedback"
  ON public.anonymous_feedback FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff delete anonymous_feedback" ON public.anonymous_feedback;
CREATE POLICY "Allow staff delete anonymous_feedback"
  ON public.anonymous_feedback FOR DELETE TO authenticated USING (true);

-- 9. ตารางเก็บสถิติการตรวจวัดสุขภาพจิตแบบไม่ระบุตัวตน (PDPA 100% — ไม่มีชื่อ/เบอร์/LINE ID)
-- ใช้สำหรับ Data Science วิเคราะห์แนวโน้มตามช่วงสอบ วัน-เวลา และระดับความเสี่ยง
CREATE TABLE IF NOT EXISTS public.screening_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pathway_type TEXT NOT NULL DEFAULT 'clinical_pathway' CHECK (pathway_type IN ('clinical_pathway', 'quick_check')),
  pathway_label TEXT DEFAULT '',
  overall_triage TEXT NOT NULL CHECK (overall_triage IN ('normal', 'mild', 'moderate', 'severe')),
  needs_crisis_hotline BOOLEAN NOT NULL DEFAULT FALSE,
  q2_score SMALLINT,
  q9_score SMALLINT,
  q9_item9_score SMALLINT,
  q8_score SMALLINT,
  st5_score SMALLINT,
  who5_score SMALLINT,
  cbi_pct SMALLINT,
  gad7_score SMALLINT,
  dimensions_completed TEXT[] DEFAULT '{}',
  qr_source TEXT DEFAULT '',
  bangkok_date TEXT NOT NULL,
  bangkok_hour SMALLINT NOT NULL CHECK (bangkok_hour >= 0 AND bangkok_hour <= 23),
  bangkok_dow SMALLINT NOT NULL CHECK (bangkok_dow >= 0 AND bangkok_dow <= 6),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_screening_logs_time
  ON public.screening_logs (created_at DESC, bangkok_date, bangkok_hour);
CREATE INDEX IF NOT EXISTS idx_screening_logs_triage
  ON public.screening_logs (overall_triage, needs_crisis_hotline);

ALTER TABLE public.screening_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous insert screening_logs" ON public.screening_logs;
CREATE POLICY "Allow anonymous insert screening_logs"
  ON public.screening_logs FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow staff read delete screening_logs" ON public.screening_logs;
CREATE POLICY "Allow staff read delete screening_logs"
  ON public.screening_logs FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff delete screening_logs" ON public.screening_logs;
CREATE POLICY "Allow staff delete screening_logs"
  ON public.screening_logs FOR DELETE TO authenticated USING (true);

-- 10. ตารางแคมเปญ QR Code ระบุจุดวางประชาสัมพันธ์ + ตารางบันทึกยอดสแกน & Conversion
CREATE TABLE IF NOT EXISTS public.qr_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  location_name TEXT NOT NULL,
  building_zone TEXT DEFAULT '',
  note TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.qr_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow staff full access qr_campaigns" ON public.qr_campaigns;
CREATE POLICY "Allow staff full access qr_campaigns"
  ON public.qr_campaigns FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.qr_scans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID REFERENCES public.qr_campaigns(id) ON DELETE SET NULL,
  qr_code TEXT NOT NULL,
  device_type TEXT DEFAULT 'mobile',
  bangkok_date TEXT NOT NULL,
  bangkok_hour SMALLINT NOT NULL CHECK (bangkok_hour >= 0 AND bangkok_hour <= 23),
  bangkok_dow SMALLINT NOT NULL CHECK (bangkok_dow >= 0 AND bangkok_dow <= 6),
  converted_assessment BOOLEAN NOT NULL DEFAULT FALSE,
  converted_booking BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_scans_code_time
  ON public.qr_scans (qr_code, created_at DESC);

ALTER TABLE public.qr_scans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous insert qr_scans" ON public.qr_scans;
CREATE POLICY "Allow anonymous insert qr_scans"
  ON public.qr_scans FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow staff read delete qr_scans" ON public.qr_scans;
CREATE POLICY "Allow staff read delete qr_scans"
  ON public.qr_scans FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow staff delete qr_scans" ON public.qr_scans;
CREATE POLICY "Allow staff delete qr_scans"
  ON public.qr_scans FOR DELETE TO authenticated USING (true);

-- 11. ตารางความจำแชทของ AI น้องฟุกุบน LINE OA (ตั้งลบอัตโนมัติทุก 14 วันตาม PDPA)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  line_user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'model')),
  content TEXT NOT NULL,
  is_crisis BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_time
  ON public.chat_messages (line_user_id, created_at DESC);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- ความจำแชทจัดการเฉพาะฝั่ง Server (Service Role Key) เท่านั้น ไม่เปิดให้ anon หรือผู้ใช้ภายนอกอ่าน
DROP POLICY IF EXISTS "Deny direct anon chat_messages" ON public.chat_messages;

-- 12. ฟังก์ชันเช็กช่วงเวลาที่เต็มแล้วตามโควต้า + วันหยุดนักขัตฤกษ์ (ซ่อนจำนวนโควต้าจาก User 100%)
DROP FUNCTION IF EXISTS public.get_booked_slots(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.get_booked_slots(TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.get_booked_slots(
  target_date TEXT,
  target_channel TEXT DEFAULT 'onsite',
  target_date_iso TEXT DEFAULT NULL
)
RETURNS TABLE (time_slot TEXT)
LANGUAGE sql
SECURITY DEFINER
AS $$
  WITH standard_slots(slot) AS (
    VALUES
      ('09:00 - 10:00'),
      ('10:00 - 11:00'),
      ('11:00 - 12:00'),
      ('13:00 - 14:00'),
      ('14:00 - 15:00')
  ),
  is_closed AS (
    SELECT EXISTS (
      SELECT 1 FROM public.closed_dates cd
      WHERE target_date_iso IS NOT NULL AND cd.date_iso = target_date_iso
    ) AS closed
  ),
  default_cap AS (
    SELECT COALESCE(
      (SELECT bs.default_slot_capacity FROM public.booking_settings bs WHERE bs.id = 1 LIMIT 1),
      2
    ) AS cap
  ),
  booked_counts AS (
    SELECT a.time_slot AS slot, COUNT(*)::INT AS cnt
    FROM public.appointments a
    WHERE (
      a.appointment_date = target_date
      OR (target_date_iso IS NOT NULL AND a.appointment_date_iso = target_date_iso)
      OR a.appointment_date_iso = target_date
    )
      AND a.channel = target_channel
      AND a.status IN ('pending', 'confirmed')
    GROUP BY a.time_slot
  ),
  all_slots AS (
    SELECT slot FROM standard_slots
    UNION
    SELECT slot FROM booked_counts
  )
  SELECT s.slot AS time_slot
  FROM all_slots s
  LEFT JOIN booked_counts bc ON bc.slot = s.slot
  CROSS JOIN default_cap dc
  CROSS JOIN is_closed ic
  WHERE ic.closed = TRUE
     OR COALESCE(bc.cnt, 0) >= COALESCE(
      (SELECT o.capacity FROM public.slot_quota_overrides o WHERE target_date_iso IS NOT NULL AND o.date_iso = target_date_iso AND o.time_slot = s.slot LIMIT 1),
      (SELECT o.capacity FROM public.slot_quota_overrides o WHERE target_date_iso IS NOT NULL AND o.date_iso = target_date_iso AND o.time_slot = '__ALL__' LIMIT 1),
      dc.cap
    );
$$;

GRANT EXECUTE ON FUNCTION public.get_booked_slots(TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_booked_slots(TEXT, TEXT, TEXT) TO authenticated;

-- 13. ฟังก์ชันตรวจสอบเบอร์โทรศัพท์ว่าเคยมีประวัติในระบบหรือไม่ (PDPA 100% — คืนค่าเฉพาะ true / false)
CREATE OR REPLACE FUNCTION public.check_returning_phone(target_phone TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  clean_digits TEXT;
BEGIN
  clean_digits := regexp_replace(COALESCE(target_phone, ''), '\D', '', 'g');
  IF char_length(clean_digits) < 9 THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE regexp_replace(COALESCE(a.contact, ''), '\D', '', 'g') = clean_digits
      AND a.status <> 'cancelled'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_returning_phone(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.check_returning_phone(TEXT) TO authenticated;

-- 14. เปิด Supabase Realtime เพื่อให้หน้า Admin ซิงค์สถานะทันที
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'appointments',
    'evaluations',
    'anonymous_feedback',
    'slot_quota_overrides',
    'booking_settings',
    'closed_dates',
    'screening_logs',
    'qr_campaigns',
    'qr_scans'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
