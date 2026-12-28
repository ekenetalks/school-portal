import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { generateReportCardPdf } from "@/lib/pdf/report-card";

const querySchema = z.object({
  studentId: z.string().uuid("Invalid student ID."),
  term: z.string().trim().min(2).max(40),
  academicYear: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Use format YYYY/YYYY (e.g. 2026/2027)."),
});

function safeFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
}

export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = querySchema.safeParse({
    studentId: request.nextUrl.searchParams.get("studentId"),
    term: request.nextUrl.searchParams.get("term"),
    academicYear: request.nextUrl.searchParams.get("academicYear"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request parameters." },
      { status: 400 }
    );
  }

  const { studentId, term, academicYear } = parsed.data;
  const supabase = await createClient();

  // Fetch target student profile (RLS also enforces ownership/guardian/staff)
  const { data: student, error: studentError } = await supabase
    .from("profiles")
    .select("id, full_name, student_code, class_name, guardian_id")
    .eq("id", studentId)
    .single();

  if (studentError || !student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  // Defense-in-depth authorization check against IDOR
  const isStaff = profile.role === "admin" || profile.role === "teacher";
  const isOwner = profile.userId === student.id;
  const isGuardian = student.guardian_id === profile.userId;

  if (!isStaff && !isOwner && !isGuardian) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: results, error: resultsError } = await supabase
    .from("results")
    .select("subject, ca_score, exam_score, remark")
    .eq("student_id", studentId)
    .eq("term", term)
    .eq("academic_year", academicYear)
    .order("subject", { ascending: true });

  if (resultsError) {
    return NextResponse.json(
      { error: "Failed to load results." },
      { status: 500 }
    );
  }

  const schoolName =
    process.env.NEXT_PUBLIC_SCHOOL_NAME?.trim() || "School Portal";

  const pdfBytes = await generateReportCardPdf({
    schoolName,
    studentName: student.full_name,
    studentCode: student.student_code ?? undefined,
    className: student.class_name ?? undefined,
    term,
    academicYear,
    rows: (results ?? []).map((row) => ({
      subject: row.subject,
      caScore: Number(row.ca_score),
      examScore: Number(row.exam_score),
      remark: row.remark,
    })),
  });

  const fileName = `report-card-${safeFilename(student.full_name)}-${safeFilename(
    term
  )}-${safeFilename(academicYear)}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
