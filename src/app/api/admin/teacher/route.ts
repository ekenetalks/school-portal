import { NextResponse } from "next/server";
import { requireRole } from "@/lib/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    await requireRole(["admin"]);

    const body = await req.json();
    const fullName = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const classId = String(body.class_id ?? "").trim() || null;

    if (!fullName || !email) {
      return NextResponse.json(
        { ok: false, message: "Full name and email are required." },
        { status: 400 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ??
      req.headers.get("origin") ??
      "http://localhost:3000";

    const admin = createAdminClient();

    const { data: inviteData, error: inviteError } =
      await admin.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName, role: "teacher" },
        redirectTo: `${origin}/auth/callback?next=/portal/teacher`,
      });

    if (inviteError || !inviteData.user) {
      return NextResponse.json(
        { ok: false, message: inviteError?.message ?? "Could not invite teacher." },
        { status: 400 }
      );
    }

    const teacherId = inviteData.user.id;

    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: teacherId,
        full_name: fullName,
        role: "teacher",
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

    if (classId) {
      const supabase = await createClient();
      const { error: classError } = await supabase
        .from("classes")
        .update({ teacher_id: teacherId, updated_at: new Date().toISOString() })
        .eq("id", classId);

      if (classError) {
        return NextResponse.json(
          { ok: false, message: `Class assignment error: ${classError.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      message: `Invite sent to ${email}.`,
      teacherId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error.";
    return NextResponse.json({ ok: false, message }, { status: 403 });
  }
}
