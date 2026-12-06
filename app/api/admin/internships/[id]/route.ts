import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/admin-only";
import { internshipFields } from "../route";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    const parsed = z.object(internshipFields).partial().safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const internship = await prisma.internship.update({ where: { id }, data: parsed.data });

    revalidatePath("/resources/internships");
    return NextResponse.json({ success: true, internship });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error updating internship";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdminApi();
    if ("error" in guard) return guard.error;

    const { id } = await params;
    await prisma.internship.delete({ where: { id } });

    revalidatePath("/resources/internships");
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error deleting internship";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
