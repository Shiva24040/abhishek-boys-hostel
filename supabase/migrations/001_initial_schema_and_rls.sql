-- ============================================================================
-- Abhishek Boys Hostel — Supabase PostgreSQL Initial Schema & RLS Migration
-- Safe, idempotent migration for production PostgreSQL / Supabase deployment.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function for updated_at triggers
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. CORE TABLES (Aligned with Prisma schema.postgresql.prisma)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public."Room" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "roomNumber" TEXT NOT NULL UNIQUE,
  "floor"      INTEGER NOT NULL DEFAULT 1 CHECK ("floor" >= 0),
  "totalBeds"  INTEGER NOT NULL DEFAULT 4 CHECK ("totalBeds" >= 1 AND "totalBeds" <= 50),
  "roomType"   TEXT NOT NULL DEFAULT 'Non-AC',
  "amenities"  TEXT NOT NULL DEFAULT 'Fan, Study Table, Wardrobe, Attached Bathroom, High-speed Wi-Fi',
  "notes"      TEXT,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "Room_floor_idx" ON public."Room" ("floor");

CREATE TABLE IF NOT EXISTS public."Bed" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "bedNumber"  TEXT NOT NULL,
  "roomId"     TEXT NOT NULL REFERENCES public."Room"("id") ON DELETE CASCADE,
  "isOccupied" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "Bed_roomId_bedNumber_key" UNIQUE ("roomId", "bedNumber")
);
CREATE INDEX IF NOT EXISTS "Bed_roomId_isOccupied_idx" ON public."Bed" ("roomId", "isOccupied");

CREATE TABLE IF NOT EXISTS public."Student" (
  "id"               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId"        TEXT NOT NULL UNIQUE,
  "fullName"         TEXT NOT NULL,
  "phone"            TEXT NOT NULL,
  "email"            TEXT,
  "parentName"       TEXT NOT NULL,
  "parentPhone"      TEXT NOT NULL,
  "collegeName"      TEXT NOT NULL,
  "course"           TEXT NOT NULL,
  "year"             TEXT NOT NULL DEFAULT '1st Year',
  "roomId"           TEXT REFERENCES public."Room"("id") ON DELETE SET NULL,
  "bedId"            TEXT UNIQUE REFERENCES public."Bed"("id") ON DELETE SET NULL,
  "joiningDate"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "leavingDate"      TIMESTAMPTZ,
  "dob"              TIMESTAMPTZ,
  "gender"           TEXT DEFAULT 'Male',
  "branch"           TEXT,
  "address"          TEXT NOT NULL,
  "city"             TEXT,
  "district"         TEXT,
  "state"            TEXT,
  "pincode"          TEXT,
  "emergencyContact" TEXT NOT NULL,
  "profilePhoto"     TEXT,
  "idProofUrl"       TEXT,
  "idProofType"      TEXT DEFAULT 'Aadhaar Card',
  "status"           TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE', 'NOTICE_PERIOD', 'LEFT')),
  "monthlyFee"       DOUBLE PRECISION NOT NULL DEFAULT 5000 CHECK ("monthlyFee" >= 0),
  "securityDeposit"  DOUBLE PRECISION NOT NULL DEFAULT 5000 CHECK ("securityDeposit" >= 0),
  "remarks"          TEXT,
  "createdAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "Student_status_idx" ON public."Student" ("status");
CREATE INDEX IF NOT EXISTS "Student_roomId_idx" ON public."Student" ("roomId");
CREATE INDEX IF NOT EXISTS "Student_email_idx" ON public."Student" ("email");

CREATE TABLE IF NOT EXISTS public."User" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "email"          TEXT NOT NULL UNIQUE,
  "username"       TEXT UNIQUE,
  "passwordHash"   TEXT,
  "name"           TEXT NOT NULL,
  "role"           TEXT NOT NULL DEFAULT 'STUDENT' CHECK ("role" IN ('ADMIN', 'WARDEN', 'STUDENT')),
  "phone"          TEXT UNIQUE,
  "avatar"         TEXT,
  "studentId"      TEXT UNIQUE REFERENCES public."Student"("id") ON DELETE SET NULL,
  "isActive"       BOOLEAN NOT NULL DEFAULT TRUE,
  "emailVerified"  TIMESTAMPTZ,
  "phoneVerified"  TIMESTAMPTZ,
  "lastLogin"      TIMESTAMPTZ,
  "authProvider"   TEXT NOT NULL DEFAULT 'credentials',
  "googleId"       TEXT UNIQUE,
  "supabaseUserId" TEXT UNIQUE,
  "createdAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "User_role_isActive_idx" ON public."User" ("role", "isActive");

CREATE TABLE IF NOT EXISTS public."profiles" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId"         TEXT NOT NULL UNIQUE REFERENCES public."User"("id") ON DELETE CASCADE,
  "supabaseUserId" TEXT UNIQUE,
  "fullName"       TEXT NOT NULL,
  "email"          TEXT NOT NULL UNIQUE,
  "phone"          TEXT,
  "avatarUrl"      TEXT,
  "role"           TEXT NOT NULL DEFAULT 'STUDENT' CHECK ("role" IN ('ADMIN', 'WARDEN', 'STUDENT')),
  "isActive"       BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "profiles_role_isActive_idx" ON public."profiles" ("role", "isActive");

CREATE TABLE IF NOT EXISTS public."bed_assignments" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId"  TEXT NOT NULL REFERENCES public."Student"("id") ON DELETE CASCADE,
  "roomId"     TEXT NOT NULL REFERENCES public."Room"("id") ON DELETE CASCADE,
  "bedId"      TEXT NOT NULL REFERENCES public."Bed"("id") ON DELETE CASCADE,
  "assignedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "releasedAt" TIMESTAMPTZ,
  "isActive"   BOOLEAN NOT NULL DEFAULT TRUE,
  "assignedBy" TEXT,
  "notes"      TEXT,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "bed_assignments_studentId_isActive_idx" ON public."bed_assignments" ("studentId", "isActive");
CREATE INDEX IF NOT EXISTS "bed_assignments_bedId_isActive_idx" ON public."bed_assignments" ("bedId", "isActive");
CREATE INDEX IF NOT EXISTS "bed_assignments_roomId_isActive_idx" ON public."bed_assignments" ("roomId", "isActive");

CREATE TABLE IF NOT EXISTS public."Payment" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId"     TEXT NOT NULL REFERENCES public."Student"("id") ON DELETE CASCADE,
  "month"         TEXT NOT NULL,
  "monthIndex"    INTEGER NOT NULL DEFAULT 10 CHECK ("monthIndex" BETWEEN 1 AND 12),
  "year"          INTEGER NOT NULL DEFAULT 2026,
  "amount"        DOUBLE PRECISION NOT NULL DEFAULT 5000 CHECK ("amount" >= 0),
  "amountPaid"    DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("amountPaid" >= 0),
  "dueDate"       TIMESTAMPTZ NOT NULL,
  "paymentDate"   TIMESTAMPTZ,
  "status"        TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PAID', 'PENDING', 'PARTIALLY_PAID', 'OVERDUE')),
  "paymentMethod" TEXT,
  "transactionId" TEXT,
  "remarks"       TEXT,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "Payment_studentId_month_idx" ON public."Payment" ("studentId", "month");
CREATE INDEX IF NOT EXISTS "Payment_month_status_idx" ON public."Payment" ("month", "status");
CREATE INDEX IF NOT EXISTS "Payment_year_monthIndex_idx" ON public."Payment" ("year", "monthIndex");

CREATE TABLE IF NOT EXISTS public."fee_records" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId"  TEXT NOT NULL REFERENCES public."Student"("id") ON DELETE CASCADE,
  "paymentId"  TEXT UNIQUE REFERENCES public."Payment"("id") ON DELETE SET NULL,
  "month"      TEXT NOT NULL,
  "monthIndex" INTEGER NOT NULL CHECK ("monthIndex" BETWEEN 1 AND 12),
  "year"       INTEGER NOT NULL,
  "amountDue"  DOUBLE PRECISION NOT NULL CHECK ("amountDue" >= 0),
  "amountPaid" DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK ("amountPaid" >= 0),
  "dueDate"    TIMESTAMPTZ NOT NULL,
  "status"     TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PAID', 'PENDING', 'PARTIALLY_PAID', 'OVERDUE')),
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "fee_records_studentId_month_key" UNIQUE ("studentId", "month")
);
CREATE INDEX IF NOT EXISTS "fee_records_month_status_idx" ON public."fee_records" ("month", "status");
CREATE INDEX IF NOT EXISTS "fee_records_year_monthIndex_idx" ON public."fee_records" ("year", "monthIndex");

CREATE TABLE IF NOT EXISTS public."Receipt" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "paymentId"     TEXT UNIQUE REFERENCES public."Payment"("id") ON DELETE SET NULL,
  "studentId"     TEXT NOT NULL REFERENCES public."Student"("id") ON DELETE CASCADE,
  "month"         TEXT NOT NULL,
  "amount"        DOUBLE PRECISION NOT NULL CHECK ("amount" > 0),
  "paymentDate"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "paymentMethod" TEXT NOT NULL DEFAULT 'UPI',
  "transactionId" TEXT NOT NULL,
  "fileUrl"       TEXT NOT NULL,
  "fileName"      TEXT NOT NULL,
  "fileSize"      INTEGER NOT NULL DEFAULT 1024,
  "fileType"      TEXT NOT NULL DEFAULT 'image/jpeg',
  "status"        TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED')),
  "adminNotes"    TEXT,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public."Complaint" (
  "id"              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId"       TEXT REFERENCES public."Student"("id") ON DELETE SET NULL,
  "studentName"     TEXT NOT NULL,
  "roomNumber"      TEXT NOT NULL,
  "title"           TEXT NOT NULL,
  "description"     TEXT NOT NULL,
  "category"        TEXT NOT NULL DEFAULT 'OTHER',
  "priority"        TEXT NOT NULL DEFAULT 'MEDIUM' CHECK ("priority" IN ('LOW', 'MEDIUM', 'HIGH', 'EMERGENCY')),
  "status"          TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  "resolutionNotes" TEXT,
  "resolvedAt"      TIMESTAMPTZ,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "Complaint_studentId_status_idx" ON public."Complaint" ("studentId", "status");
CREATE INDEX IF NOT EXISTS "Complaint_status_priority_idx" ON public."Complaint" ("status", "priority");

CREATE TABLE IF NOT EXISTS public."complaint_history" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "complaintId" TEXT NOT NULL REFERENCES public."Complaint"("id") ON DELETE CASCADE,
  "status"      TEXT NOT NULL,
  "note"        TEXT,
  "changedBy"   TEXT NOT NULL DEFAULT 'System',
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "complaint_history_complaintId_createdAt_idx" ON public."complaint_history" ("complaintId", "createdAt");

CREATE TABLE IF NOT EXISTS public."Announcement" (
  "id"        TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "title"     TEXT NOT NULL,
  "content"   TEXT NOT NULL,
  "category"  TEXT NOT NULL DEFAULT 'GENERAL',
  "priority"  TEXT NOT NULL DEFAULT 'NORMAL' CHECK ("priority" IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  "isActive"  BOOLEAN NOT NULL DEFAULT TRUE,
  "postedBy"  TEXT NOT NULL DEFAULT 'Chief Warden',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public."HostelNotice" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "title"         TEXT NOT NULL,
  "description"   TEXT NOT NULL,
  "category"      TEXT NOT NULL DEFAULT 'GENERAL',
  "priority"      TEXT NOT NULL DEFAULT 'NORMAL' CHECK ("priority" IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  "publishedAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "expiresAt"     TIMESTAMPTZ,
  "attachmentUrl" TEXT,
  "isActive"      BOOLEAN NOT NULL DEFAULT TRUE,
  "createdBy"     TEXT NOT NULL DEFAULT 'Chief Warden',
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "HostelNotice_isActive_publishedAt_idx" ON public."HostelNotice" ("isActive", "publishedAt");

CREATE TABLE IF NOT EXISTS public."audit_logs" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "actorId"    TEXT REFERENCES public."User"("id") ON DELETE SET NULL,
  "actorEmail" TEXT,
  "actorRole"  TEXT,
  "action"     TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId"   TEXT,
  "details"    TEXT,
  "ipAddress"  TEXT,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "audit_logs_actorId_createdAt_idx" ON public."audit_logs" ("actorId", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_logs_entityType_entityId_idx" ON public."audit_logs" ("entityType", "entityId");
CREATE INDEX IF NOT EXISTS "audit_logs_createdAt_idx" ON public."audit_logs" ("createdAt");

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS) POLICIES FOR SUPABASE
-- ============================================================================

-- Helper functions evaluated in Postgres using Supabase auth.uid()
CREATE OR REPLACE FUNCTION public.is_hostel_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."profiles" p
    WHERE p."supabaseUserId" = auth.uid()::text
      AND p."isActive" = TRUE
      AND p."role" IN ('ADMIN', 'WARDEN')
  );
$$;

CREATE OR REPLACE FUNCTION public.current_hostel_student_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u."studentId"
  FROM public."User" u
  WHERE u."supabaseUserId" = auth.uid()::text
    AND u."isActive" = TRUE
  LIMIT 1;
$$;

-- Enable RLS across all sensitive tables
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Student" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Room" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Bed" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."bed_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."fee_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Receipt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Complaint" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."complaint_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Announcement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HostelNotice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."audit_logs" ENABLE ROW LEVEL SECURITY;

-- Profiles & Users: users can read own profile; admins can read/manage all.
-- Users CANNOT self-elevate role (role changes restricted to admins only).
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public."profiles";
CREATE POLICY "profiles_select_own_or_admin" ON public."profiles"
  FOR SELECT USING ("supabaseUserId" = auth.uid()::text OR public.is_hostel_admin());

DROP POLICY IF EXISTS "profiles_update_own_safe_or_admin" ON public."profiles";
CREATE POLICY "profiles_update_own_safe_or_admin" ON public."profiles"
  FOR UPDATE USING ("supabaseUserId" = auth.uid()::text OR public.is_hostel_admin())
  WITH CHECK (
    public.is_hostel_admin()
    OR ("supabaseUserId" = auth.uid()::text AND "role" = 'STUDENT')
  );

DROP POLICY IF EXISTS "user_select_own_or_admin" ON public."User";
CREATE POLICY "user_select_own_or_admin" ON public."User"
  FOR SELECT USING ("supabaseUserId" = auth.uid()::text OR public.is_hostel_admin());

-- Students: students can only read/update their own record; admins manage all
DROP POLICY IF EXISTS "student_select_own_or_admin" ON public."Student";
CREATE POLICY "student_select_own_or_admin" ON public."Student"
  FOR SELECT USING ("id" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "student_admin_all" ON public."Student";
CREATE POLICY "student_admin_all" ON public."Student"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

-- Rooms & Beds: authenticated users can read own assigned room/bed; admins manage all
DROP POLICY IF EXISTS "room_select_assigned_or_admin" ON public."Room";
CREATE POLICY "room_select_assigned_or_admin" ON public."Room"
  FOR SELECT USING (
    public.is_hostel_admin()
    OR EXISTS (
      SELECT 1 FROM public."Student" s
      WHERE s."id" = public.current_hostel_student_id() AND s."roomId" = "Room"."id"
    )
  );

DROP POLICY IF EXISTS "room_admin_all" ON public."Room";
CREATE POLICY "room_admin_all" ON public."Room"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "bed_select_assigned_or_admin" ON public."Bed";
CREATE POLICY "bed_select_assigned_or_admin" ON public."Bed"
  FOR SELECT USING (
    public.is_hostel_admin()
    OR EXISTS (
      SELECT 1 FROM public."Student" s
      WHERE s."id" = public.current_hostel_student_id() AND s."bedId" = "Bed"."id"
    )
  );

DROP POLICY IF EXISTS "bed_admin_all" ON public."Bed";
CREATE POLICY "bed_admin_all" ON public."Bed"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "bed_assignments_select_own_or_admin" ON public."bed_assignments";
CREATE POLICY "bed_assignments_select_own_or_admin" ON public."bed_assignments"
  FOR SELECT USING ("studentId" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "bed_assignments_admin_all" ON public."bed_assignments";
CREATE POLICY "bed_assignments_admin_all" ON public."bed_assignments"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

-- Payments, Fee Records & Receipts: strict student isolation
DROP POLICY IF EXISTS "payment_select_own_or_admin" ON public."Payment";
CREATE POLICY "payment_select_own_or_admin" ON public."Payment"
  FOR SELECT USING ("studentId" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "payment_admin_all" ON public."Payment";
CREATE POLICY "payment_admin_all" ON public."Payment"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "fee_records_select_own_or_admin" ON public."fee_records";
CREATE POLICY "fee_records_select_own_or_admin" ON public."fee_records"
  FOR SELECT USING ("studentId" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "fee_records_admin_all" ON public."fee_records";
CREATE POLICY "fee_records_admin_all" ON public."fee_records"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "receipt_select_own_or_admin" ON public."Receipt";
CREATE POLICY "receipt_select_own_or_admin" ON public."Receipt"
  FOR SELECT USING ("studentId" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "receipt_insert_own_pending" ON public."Receipt";
CREATE POLICY "receipt_insert_own_pending" ON public."Receipt"
  FOR INSERT WITH CHECK (
    public.is_hostel_admin()
    OR ("studentId" = public.current_hostel_student_id() AND "status" = 'PENDING')
  );

DROP POLICY IF EXISTS "receipt_admin_update_delete" ON public."Receipt";
CREATE POLICY "receipt_admin_update_delete" ON public."Receipt"
  FOR UPDATE USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

-- Complaints & History: students read/insert own; admins manage all
DROP POLICY IF EXISTS "complaint_select_own_or_admin" ON public."Complaint";
CREATE POLICY "complaint_select_own_or_admin" ON public."Complaint"
  FOR SELECT USING ("studentId" = public.current_hostel_student_id() OR public.is_hostel_admin());

DROP POLICY IF EXISTS "complaint_insert_own_or_admin" ON public."Complaint";
CREATE POLICY "complaint_insert_own_or_admin" ON public."Complaint"
  FOR INSERT WITH CHECK (
    public.is_hostel_admin()
    OR ("studentId" = public.current_hostel_student_id() AND "status" = 'OPEN')
  );

DROP POLICY IF EXISTS "complaint_admin_update_delete" ON public."Complaint";
CREATE POLICY "complaint_admin_update_delete" ON public."Complaint"
  FOR UPDATE USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "complaint_history_select_own_or_admin" ON public."complaint_history";
CREATE POLICY "complaint_history_select_own_or_admin" ON public."complaint_history"
  FOR SELECT USING (
    public.is_hostel_admin()
    OR EXISTS (
      SELECT 1 FROM public."Complaint" c
      WHERE c."id" = "complaint_history"."complaintId"
        AND c."studentId" = public.current_hostel_student_id()
    )
  );

-- Announcements & Notices: authenticated users read active items; admins manage all
DROP POLICY IF EXISTS "announcement_select_authenticated" ON public."Announcement";
CREATE POLICY "announcement_select_authenticated" ON public."Announcement"
  FOR SELECT USING (auth.uid() IS NOT NULL AND ("isActive" = TRUE OR public.is_hostel_admin()));

DROP POLICY IF EXISTS "announcement_admin_all" ON public."Announcement";
CREATE POLICY "announcement_admin_all" ON public."Announcement"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

DROP POLICY IF EXISTS "notice_select_authenticated" ON public."HostelNotice";
CREATE POLICY "notice_select_authenticated" ON public."HostelNotice"
  FOR SELECT USING (auth.uid() IS NOT NULL AND ("isActive" = TRUE OR public.is_hostel_admin()));

DROP POLICY IF EXISTS "notice_admin_all" ON public."HostelNotice";
CREATE POLICY "notice_admin_all" ON public."HostelNotice"
  FOR ALL USING (public.is_hostel_admin()) WITH CHECK (public.is_hostel_admin());

-- Audit logs: Admin-only read
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public."audit_logs";
CREATE POLICY "audit_logs_admin_select" ON public."audit_logs"
  FOR SELECT USING (public.is_hostel_admin());
