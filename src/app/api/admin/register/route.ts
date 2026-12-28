import { NextResponse } from "next/server";
import { requireRole } from "@/lib/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    // 1. Verify caller is an authenticated admin
    await requireRole(["admin"]);

    const body = await req.json();
    const fullName = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const admissionNo = String(body.admission_no ?? "").trim();
    const classId = String(body.class_id ?? "").trim();
    const rollNumber = String(body.roll_number ?? "").trim() || null;
    const dateOfBirth = String(body.date_of_birth ?? "").trim() || null;
    const gender = String(body.gender ?? "").trim() || null;
    const guardianId = String(body.guardian_id ?? "").trim() || null;
    const guardianPhone = String(body.guardian_phone ?? "").trim() || null;

    if (!fullName || !email || !admissionNo || !classId) {
      return NextResponse.json(
        { ok: false, message: "Full name, email, admission number, and class are required." },
        { status: 400 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ??
      req.headers.get("origin") ??
      "http://localhost:3000";

    const admin = createAdminClient();

    // 2. Invite student by email
    const { data: inviteData, error: inviteError } =
      await admin.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName, role: "student" },
        redirectTo: `${origin}/auth/callback?next=/portal/student`,
      });

    if (inviteError || !inviteData.user) {
      return NextResponse.json(
        { ok: false, message: inviteError?.message ?? "Could not invite student." },
        { status: 400 }
      );
    }

    const studentId = inviteData.user.id;
    const supabase = await createClient();

    // 3. Ensure profiles row exists with role='student'
    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: studentId,
        full_name: fullName,
        role: "student",
        is_active: true,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      return NextResponse.json(
        { ok: false, message: `Profile error: ${profileError.message}` },
        { status: 500 }
      );
    }

    // 4. Save student_details
    const { error: detailsError } = await supabase.from("student_details").upsert(
      {
        student_id: studentId,
        admission_no: admissionNo,
        date_of_birth: dateOfBirth,
        gender,
        guardian_id: guardianId,
        guardian_phone: guardianPhone,
      },
      { onConflict: "student_id" }
    );

    if (detailsError) {
      return NextResponse.json(
        { ok: false, message: `Details error: ${detailsError.message}` },
        { status: 500 }
      );
    }

    // 5. Enroll in initial class
    const { error: enrollError } = await supabase
      .from("class_enrollments")
      .upsert(
        {
          class_id: classId,
          student_id: studentId,
          roll_number: rollNumber,
          status: "active",
        },
        { onConflict: "class_id,student_id" }
      );

    if (enrollError) {
      return NextResponse.json(
        { ok: false, message: `Enrollment error: ${enrollError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Invite sent to ${email} and enrolled successfully.`,
      studentId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error.";
    return NextResponse.json({ ok: false, message }, { status: 403 });
  }
}
